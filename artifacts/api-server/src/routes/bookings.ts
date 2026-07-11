import { Router } from "express";
import { db } from "@workspace/db";
import { seatBookingsTable } from "@workspace/db/schema";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

// GET /bookings — return current user's confirmed bookings
router.get("/bookings", requireAuth, async (req, res) => {
  try {
    const clerkUserId = (req as any).clerkUserId as string;
    const bookings = await db
      .select()
      .from(seatBookingsTable)
      .where(
        and(
          eq(seatBookingsTable.clerkUserId, clerkUserId),
          eq(seatBookingsTable.status, "confirmed"),
        ),
      )
      .orderBy(seatBookingsTable.createdAt);
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch bookings" });
  }
});

// GET /bookings/taken — all confirmed seat coordinates (section+row+seat) for a match
router.get("/bookings/taken", requireAuth, async (req, res) => {
  try {
    const matchId = (req.query.matchId as string) || "WC2026_FINAL";
    const taken = await db
      .select({
        section: seatBookingsTable.section,
        rowLabel: seatBookingsTable.rowLabel,
        seatNumber: seatBookingsTable.seatNumber,
        clerkUserId: seatBookingsTable.clerkUserId,
      })
      .from(seatBookingsTable)
      .where(
        and(
          eq(seatBookingsTable.matchId, matchId),
          eq(seatBookingsTable.status, "confirmed"),
        ),
      );
    res.json(taken);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch taken seats" });
  }
});

// POST /bookings — book a seat
router.post("/bookings", requireAuth, async (req, res) => {
  try {
    const clerkUserId = (req as any).clerkUserId as string;
    const { section, rowLabel, seatNumber, matchId = "WC2026_FINAL" } = req.body as {
      section: string;
      rowLabel: string;
      seatNumber: number;
      matchId?: string;
    };

    if (!section || !rowLabel || seatNumber == null) {
      return res.status(400).json({ error: "section, rowLabel, and seatNumber are required" });
    }

    // Check not already taken
    const existing = await db
      .select()
      .from(seatBookingsTable)
      .where(
        and(
          eq(seatBookingsTable.section, section),
          eq(seatBookingsTable.rowLabel, rowLabel),
          eq(seatBookingsTable.seatNumber, seatNumber),
          eq(seatBookingsTable.matchId, matchId),
          eq(seatBookingsTable.status, "confirmed"),
        ),
      );

    if (existing.length > 0) {
      return res.status(409).json({ error: "Seat already booked" });
    }

    const [booking] = await db
      .insert(seatBookingsTable)
      .values({ clerkUserId, section, rowLabel, seatNumber, matchId, status: "confirmed" })
      .returning();

    res.status(201).json(booking);
  } catch (err) {
    res.status(500).json({ error: "Failed to book seat" });
  }
});

// DELETE /bookings/:id — cancel a booking
router.delete("/bookings/:id", requireAuth, async (req, res) => {
  try {
    const clerkUserId = (req as any).clerkUserId as string;
    const id = Number(req.params.id);

    const [updated] = await db
      .update(seatBookingsTable)
      .set({ status: "cancelled" })
      .where(
        and(
          eq(seatBookingsTable.id, id),
          eq(seatBookingsTable.clerkUserId, clerkUserId),
          eq(seatBookingsTable.status, "confirmed"),
        ),
      )
      .returning();

    if (!updated) {
      return res.status(404).json({ error: "Booking not found or already cancelled" });
    }
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: "Failed to cancel booking" });
  }
});

export default router;
