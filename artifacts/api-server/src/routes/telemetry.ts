import { Router } from "express";
import { db } from "@workspace/db";
import { mockTelemetryTable, stadiumZonesTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { GetTelemetryByZoneParams } from "@workspace/api-zod";

const router = Router();

router.get("/telemetry", async (req, res) => {
  try {
    // Get latest reading per zone per metric type
    const readings = await db
      .select({
        id: mockTelemetryTable.id,
        zoneId: mockTelemetryTable.zoneId,
        zoneName: stadiumZonesTable.name,
        metricType: mockTelemetryTable.metricType,
        value: mockTelemetryTable.value,
        timestamp: mockTelemetryTable.timestamp,
      })
      .from(mockTelemetryTable)
      .innerJoin(stadiumZonesTable, eq(mockTelemetryTable.zoneId, stadiumZonesTable.id))
      .orderBy(desc(mockTelemetryTable.timestamp))
      .limit(100);

    res.json(
      readings.map((r) => ({
        id: r.id,
        zoneId: r.zoneId,
        zoneName: r.zoneName,
        metricType: r.metricType,
        value: r.value,
        timestamp: r.timestamp.toISOString(),
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Failed to list telemetry");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/telemetry/:zoneId", async (req, res) => {
  try {
    const params = GetTelemetryByZoneParams.safeParse({ zoneId: Number(req.params["zoneId"]) });
    if (!params.success) {
      res.status(400).json({ error: "Invalid zone id" });
      return;
    }
    const readings = await db
      .select({
        id: mockTelemetryTable.id,
        zoneId: mockTelemetryTable.zoneId,
        zoneName: stadiumZonesTable.name,
        metricType: mockTelemetryTable.metricType,
        value: mockTelemetryTable.value,
        timestamp: mockTelemetryTable.timestamp,
      })
      .from(mockTelemetryTable)
      .innerJoin(stadiumZonesTable, eq(mockTelemetryTable.zoneId, stadiumZonesTable.id))
      .where(eq(mockTelemetryTable.zoneId, params.data.zoneId))
      .orderBy(desc(mockTelemetryTable.timestamp))
      .limit(50);

    res.json(
      readings.map((r) => ({
        id: r.id,
        zoneId: r.zoneId,
        zoneName: r.zoneName,
        metricType: r.metricType,
        value: r.value,
        timestamp: r.timestamp.toISOString(),
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Failed to get telemetry for zone");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
