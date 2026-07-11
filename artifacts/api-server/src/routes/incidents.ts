import { Router } from "express";
import { db } from "@workspace/db";
import { incidentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  ListIncidentsQueryParams,
  CreateIncidentBody,
  UpdateIncidentBody,
  UpdateIncidentParams,
} from "@workspace/api-zod";
import { anthropic } from "../lib/anthropic";

const router = Router();

function formatIncident(i: typeof incidentsTable.$inferSelect) {
  return {
    id: i.id,
    description: i.description,
    category: i.category,
    priority: i.priority,
    status: i.status,
    recommendedAction: i.recommendedAction ?? null,
    reporterId: i.reporterId ?? null,
    createdAt: i.createdAt.toISOString(),
  };
}

router.get("/incidents", async (req, res) => {
  try {
    const query = ListIncidentsQueryParams.safeParse(req.query);
    let incidents = await db
      .select()
      .from(incidentsTable)
      .orderBy(incidentsTable.createdAt);

    if (query.success && query.data.status) {
      incidents = incidents.filter((i) => i.status === query.data.status);
    }
    res.json(incidents.map(formatIncident));
  } catch (err) {
    req.log.error({ err }, "Failed to list incidents");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/incidents", async (req, res) => {
  try {
    const body = CreateIncidentBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }

    // AI analysis of incident
    let category: string = "other";
    let priority: string = "medium";
    let recommendedAction: string = "Assess situation and follow standard protocol.";

    try {
      const message = await anthropic.messages.create({
        model: "claude-haiku-4-5",
        max_tokens: 300,
        system: `You are a FIFA 2026 stadium operations AI. Analyze the incident description and respond with ONLY a JSON object with these fields:
- category: one of [safety, security, maintenance, medical, crowd_control, other]
- priority: one of [low, medium, high, critical]
- recommendedAction: a concise, actionable response plan in 1-2 sentences

Respond with ONLY the JSON object, no other text.`,
        messages: [{ role: "user", content: body.data.description }],
      });

      const raw =
        message.content[0]?.type === "text" ? message.content[0].text.trim() : "{}";
      const cleaned = raw.replace(/^```json?\s*/i, "").replace(/```\s*$/i, "").trim();
      const parsed = JSON.parse(cleaned);
      if (parsed.category) category = parsed.category;
      if (parsed.priority) priority = parsed.priority;
      if (parsed.recommendedAction) recommendedAction = parsed.recommendedAction;
    } catch (aiErr) {
      req.log.warn({ aiErr }, "AI analysis failed, using defaults");
    }

    const [incident] = await db
      .insert(incidentsTable)
      .values({
        description: body.data.description,
        category: category as "safety" | "security" | "maintenance" | "medical" | "crowd_control" | "other",
        priority: priority as "low" | "medium" | "high" | "critical",
        status: "open",
        recommendedAction,
        reporterId: body.data.reporterId ?? null,
      })
      .returning();

    if (!incident) {
      res.status(500).json({ error: "Failed to create incident" });
      return;
    }
    res.status(201).json(formatIncident(incident));
  } catch (err) {
    req.log.error({ err }, "Failed to create incident");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/incidents/:id", async (req, res) => {
  try {
    const params = UpdateIncidentParams.safeParse({ id: Number(req.params["id"]) });
    if (!params.success) {
      res.status(400).json({ error: "Invalid incident id" });
      return;
    }
    const [incident] = await db
      .select()
      .from(incidentsTable)
      .where(eq(incidentsTable.id, params.data.id));
    if (!incident) {
      res.status(404).json({ error: "Incident not found" });
      return;
    }
    res.json(formatIncident(incident));
  } catch (err) {
    req.log.error({ err }, "Failed to get incident");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/incidents/:id", async (req, res) => {
  try {
    const params = UpdateIncidentParams.safeParse({ id: Number(req.params["id"]) });
    if (!params.success) {
      res.status(400).json({ error: "Invalid incident id" });
      return;
    }
    const body = UpdateIncidentBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }
    const [existing] = await db
      .select()
      .from(incidentsTable)
      .where(eq(incidentsTable.id, params.data.id));
    if (!existing) {
      res.status(404).json({ error: "Incident not found" });
      return;
    }
    const [updated] = await db
      .update(incidentsTable)
      .set({
        ...(body.data.status !== undefined && { status: body.data.status }),
        ...(body.data.priority !== undefined && { priority: body.data.priority }),
        ...(body.data.recommendedAction !== undefined && { recommendedAction: body.data.recommendedAction }),
      })
      .where(eq(incidentsTable.id, params.data.id))
      .returning();
    if (!updated) {
      res.status(500).json({ error: "Update failed" });
      return;
    }
    res.json(formatIncident(updated));
  } catch (err) {
    req.log.error({ err }, "Failed to update incident");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
