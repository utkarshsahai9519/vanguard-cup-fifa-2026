import { Router } from "express";
import { db } from "@workspace/db";
import { stadiumZonesTable, incidentsTable } from "@workspace/db";
import { AskConciergeBody, AskAllocatorBody } from "@workspace/api-zod";
import { anthropic } from "../lib/anthropic";

const router = Router();

const STADIUM_CONTEXT = `
You are the official AI concierge for the Vanguard Cup — FIFA 2026 Smart Stadium Operations Hub.
The FIFA World Cup 2026 is hosted across cities in the USA, Canada, and Mexico.

Stadium information:
- Gates: North Gate, South Gate, East Gate, West Gate, Main Entrance
- Zones: North Stand, South Stand, East Stand, West Stand, Concourse A, Concourse B, VIP Section, Media Zone, Family Zone, Food Court
- Amenities: First aid stations at each gate, nursing rooms in Family Zone, accessible routes at all entrances
- Transit: Metro lines stop at Stadium Station every 8 minutes, shuttle buses run every 15 minutes from Parking Lots A-D
- Match days: Doors open 90 minutes before kickoff; arrive 2+ hours early for security screening
- Sustainability: Recycling bins are green, general waste is gray, food waste is brown
- Emergency: Nearest exit signs are always lit green; staff wear orange vests

Respond helpfully, concisely, and in the language requested. Be warm and professional.
`;

router.post("/ai/concierge", async (req, res) => {
  try {
    const body = AskConciergeBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    const language = body.data.language ?? "en";
    const languageNames: Record<string, string> = {
      en: "English",
      es: "Spanish",
      fr: "French",
      ar: "Arabic",
      pt: "Portuguese",
      de: "German",
      zh: "Chinese (Simplified)",
    };
    const langName = languageNames[language] ?? "English";

    const systemPrompt = `${STADIUM_CONTEXT}
${body.data.context ? `Current context: ${body.data.context}` : ""}

IMPORTANT: Respond entirely in ${langName}. Keep your reply concise and helpful (max 3-4 sentences unless a longer list is needed).`;

    const message = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 400,
      system: systemPrompt,
      messages: [
        { role: "user", content: body.data.message },
      ],
    });

    const reply =
      message.content[0]?.type === "text"
        ? message.content[0].text.trim()
        : "I'm sorry, I could not generate a response. Please try again.";

    res.json({ reply, language });
  } catch (err) {
    req.log.error({ err }, "Concierge AI error");
    res.status(500).json({ error: "AI concierge is temporarily unavailable. Please try again." });
  }
});

router.post("/ai/allocator", async (req, res) => {
  try {
    const body = AskAllocatorBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    // Gather current stadium state to inform the AI
    const zones = await db.select().from(stadiumZonesTable);
    const openIncidents = await db.select().from(incidentsTable);
    const activeIncidents = openIncidents.filter((i) => i.status !== "resolved");

    const zoneContext = zones
      .map((z) => `- ${z.name}: density ${z.currentDensityScore}%, wait ${z.waitTimeMins}min, status: ${z.status}`)
      .join("\n");

    const incidentContext =
      activeIncidents.length > 0
        ? activeIncidents
            .slice(0, 5)
            .map((i) => `- [${i.priority.toUpperCase()}] ${i.category}: ${i.description.substring(0, 80)}`)
            .join("\n")
        : "No active incidents";

    const systemPrompt = `You are the Smart Asset Allocator AI for FIFA 2026 Vanguard Cup stadium operations.

Current stadium status:
${zoneContext}

Active incidents:
${incidentContext}

${body.data.zoneContext ? `Additional context: ${body.data.zoneContext}` : ""}

Provide a concise, actionable allocation plan. Respond with a JSON object containing:
- plan: a brief 2-3 sentence overall strategy
- recommendations: an array of 3-6 specific, actionable steps (strings)

Respond ONLY with the JSON object.`;

    const message = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 600,
      system: systemPrompt,
      messages: [
        { role: "user", content: body.data.query },
      ],
    });

    const raw =
      message.content[0]?.type === "text" ? message.content[0].text.trim() : "{}";

    let plan = "Unable to generate plan at this time.";
    let recommendations: string[] = ["Please try again or contact operations center."];

    try {
      // Strip markdown code fences if present
      const cleaned = raw.replace(/^```json?\s*/i, "").replace(/```\s*$/i, "").trim();
      const parsed = JSON.parse(cleaned);
      if (parsed.plan) plan = parsed.plan;
      if (Array.isArray(parsed.recommendations)) recommendations = parsed.recommendations;
    } catch {
      plan = raw;
      recommendations = ["See plan above for details."];
    }

    res.json({ plan, recommendations });
  } catch (err) {
    req.log.error({ err }, "Allocator AI error");
    res.status(500).json({ error: "AI allocator is temporarily unavailable. Please try again." });
  }
});

export default router;
