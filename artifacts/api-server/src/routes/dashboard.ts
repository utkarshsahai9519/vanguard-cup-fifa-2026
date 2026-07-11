import { Router } from "express";
import { db } from "@workspace/db";
import { stadiumZonesTable, incidentsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router = Router();

router.get("/dashboard/summary", async (req, res) => {
  try {
    const zones = await db.select().from(stadiumZonesTable);
    const incidents = await db.select().from(incidentsTable).orderBy(incidentsTable.createdAt);

    const totalZones = zones.length;
    const criticalZones = zones.filter((z) => z.status === "critical").length;
    const busyZones = zones.filter((z) => z.status === "busy").length;
    const openIncidents = incidents.filter((i) => i.status === "open" || i.status === "in_progress").length;
    const criticalIncidents = incidents.filter((i) => i.priority === "critical").length;
    const avgDensity =
      totalZones > 0 ? zones.reduce((sum, z) => sum + z.currentDensityScore, 0) / totalZones : 0;
    const avgWaitTime =
      totalZones > 0 ? zones.reduce((sum, z) => sum + z.waitTimeMins, 0) / totalZones : 0;

    const recentIncidents = incidents
      .filter((i) => i.status === "open" || i.status === "in_progress")
      .slice(-5)
      .reverse()
      .map((i) => ({
        id: i.id,
        description: i.description,
        category: i.category,
        priority: i.priority,
        status: i.status,
        recommendedAction: i.recommendedAction ?? null,
        reporterId: i.reporterId ?? null,
        createdAt: i.createdAt.toISOString(),
      }));

    const zoneAlerts = zones
      .filter((z) => z.status === "critical" || z.status === "busy")
      .map((z) => ({
        id: z.id,
        name: z.name,
        currentDensityScore: z.currentDensityScore,
        waitTimeMins: z.waitTimeMins,
        status: z.status,
        createdAt: z.createdAt.toISOString(),
      }));

    res.json({
      totalZones,
      criticalZones,
      busyZones,
      openIncidents,
      criticalIncidents,
      avgDensity: Math.round(avgDensity * 10) / 10,
      avgWaitTime: Math.round(avgWaitTime * 10) / 10,
      recentIncidents,
      zoneAlerts,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get dashboard summary");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
