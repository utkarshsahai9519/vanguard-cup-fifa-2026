import { pgTable, serial, integer, text, real, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const mockTelemetryTable = pgTable("mock_telemetry", {
  id: serial("id").primaryKey(),
  zoneId: integer("zone_id").notNull(),
  metricType: text("metric_type", {
    enum: ["crowd_density", "wait_time", "concession_level", "waste_accumulation", "transit_congestion"],
  }).notNull(),
  value: real("value").notNull(),
  timestamp: timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMockTelemetrySchema = createInsertSchema(mockTelemetryTable).omit({ id: true });
export type InsertMockTelemetry = z.infer<typeof insertMockTelemetrySchema>;
export type MockTelemetry = typeof mockTelemetryTable.$inferSelect;
