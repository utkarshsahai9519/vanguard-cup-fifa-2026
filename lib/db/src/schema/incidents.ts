import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const incidentsTable = pgTable("incidents", {
  id: serial("id").primaryKey(),
  description: text("description").notNull(),
  category: text("category", {
    enum: ["safety", "security", "maintenance", "medical", "crowd_control", "other"],
  }).notNull().default("other"),
  priority: text("priority", {
    enum: ["low", "medium", "high", "critical"],
  }).notNull().default("medium"),
  status: text("status", {
    enum: ["open", "in_progress", "resolved"],
  }).notNull().default("open"),
  recommendedAction: text("recommended_action"),
  reporterId: integer("reporter_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertIncidentSchema = createInsertSchema(incidentsTable).omit({ id: true, createdAt: true });
export type InsertIncident = z.infer<typeof insertIncidentSchema>;
export type Incident = typeof incidentsTable.$inferSelect;
