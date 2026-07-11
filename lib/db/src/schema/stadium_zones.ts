import { pgTable, serial, text, timestamp, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const stadiumZonesTable = pgTable("stadium_zones", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  currentDensityScore: real("current_density_score").notNull().default(0),
  waitTimeMins: real("wait_time_mins").notNull().default(0),
  status: text("status", { enum: ["normal", "busy", "critical", "closed"] }).notNull().default("normal"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertStadiumZoneSchema = createInsertSchema(stadiumZonesTable).omit({ id: true, createdAt: true });
export type InsertStadiumZone = z.infer<typeof insertStadiumZoneSchema>;
export type StadiumZone = typeof stadiumZonesTable.$inferSelect;
