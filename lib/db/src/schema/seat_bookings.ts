import { pgTable, serial, text, integer, timestamp, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const seatBookingsTable = pgTable("seat_bookings", {
  id: serial("id").primaryKey(),
  clerkUserId: text("clerk_user_id").notNull(),
  section: text("section").notNull(), // e.g. "A", "B", "C", "VIP"
  rowLabel: text("row_label").notNull(), // e.g. "1", "2" ... "20"
  seatNumber: integer("seat_number").notNull(),
  matchId: text("match_id").notNull().default("WC2026_FINAL"),
  status: text("status", { enum: ["confirmed", "cancelled"] }).notNull().default("confirmed"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  // Prevent double-booking same seat
  unique().on(t.section, t.rowLabel, t.seatNumber, t.matchId, t.status),
]);

export const insertSeatBookingSchema = createInsertSchema(seatBookingsTable).omit({ id: true, createdAt: true });
export type InsertSeatBooking = z.infer<typeof insertSeatBookingSchema>;
export type SeatBooking = typeof seatBookingsTable.$inferSelect;
