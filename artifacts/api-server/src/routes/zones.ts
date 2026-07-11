import { Router } from "express";
import { db } from "@workspace/db";
import { stadiumZonesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { UpdateZoneBody, UpdateZoneParams } from "@workspace/api-zod";

const router = Router();

router.get("/zones", async (req, res) => {
  try {
    const zones = await db.select().from(stadiumZonesTable).orderBy(stadiumZonesTable.id);
    res.json(
      zones.map((z) => ({
        id: z.id,
        name: z.name,
        currentDensityScore: z.currentDensityScore,
        waitTimeMins: z.waitTimeMins,
        status: z.status,
        createdAt: z.createdAt.toISOString(),
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Failed to list zones");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/zones/:id", async (req, res) => {
  try {
    const params = UpdateZoneParams.safeParse({ id: Number(req.params["id"]) });
    if (!params.success) {
      res.status(400).json({ error: "Invalid zone id" });
      return;
    }
    const [zone] = await db
      .select()
      .from(stadiumZonesTable)
      .where(eq(stadiumZonesTable.id, params.data.id));
    if (!zone) {
      res.status(404).json({ error: "Zone not found" });
      return;
    }
    res.json({
      id: zone.id,
      name: zone.name,
      currentDensityScore: zone.currentDensityScore,
      waitTimeMins: zone.waitTimeMins,
      status: zone.status,
      createdAt: zone.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get zone");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.patch("/zones/:id", async (req, res) => {
  try {
    const params = UpdateZoneParams.safeParse({ id: Number(req.params["id"]) });
    if (!params.success) {
      res.status(400).json({ error: "Invalid zone id" });
      return;
    }
    const body = UpdateZoneBody.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({ error: "Invalid request body" });
      return;
    }
    const [existing] = await db
      .select()
      .from(stadiumZonesTable)
      .where(eq(stadiumZonesTable.id, params.data.id));
    if (!existing) {
      res.status(404).json({ error: "Zone not found" });
      return;
    }
    const [updated] = await db
      .update(stadiumZonesTable)
      .set({
        ...(body.data.currentDensityScore !== undefined && { currentDensityScore: body.data.currentDensityScore }),
        ...(body.data.waitTimeMins !== undefined && { waitTimeMins: body.data.waitTimeMins }),
        ...(body.data.status !== undefined && { status: body.data.status }),
      })
      .where(eq(stadiumZonesTable.id, params.data.id))
      .returning();
    if (!updated) {
      res.status(500).json({ error: "Update failed" });
      return;
    }
    res.json({
      id: updated.id,
      name: updated.name,
      currentDensityScore: updated.currentDensityScore,
      waitTimeMins: updated.waitTimeMins,
      status: updated.status,
      createdAt: updated.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to update zone");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
