import { Router } from "express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { clerkClient } from "@clerk/express";

const router = Router();

// Staff emails granted staff role on JIT provisioning
const STAFF_EMAILS = new Set([
  "staff@vanguard26.com",
  "ops@vanguard26.com",
  "security@vanguard26.com",
]);

// POST /users/sync — JIT provisioning: creates or returns local user for Clerk session
router.post("/users/sync", requireAuth, async (req, res) => {
  try {
    const clerkUserId = (req as any).clerkUserId as string;

    // Look up Clerk user to get email
    const clerkUser = await clerkClient.users.getUser(clerkUserId);
    const email = clerkUser.emailAddresses[0]?.emailAddress ?? "";
    const username = clerkUser.username ?? clerkUser.firstName ?? email.split("@")[0] ?? clerkUserId;

    // Determine role
    const existingMeta = (clerkUser.publicMetadata as Record<string, unknown>) ?? {};
    let role = (existingMeta.role as string) ?? null;

    if (!role) {
      role = STAFF_EMAILS.has(email) ? "staff" : "fan";
      // Persist role into Clerk publicMetadata so it's available in JWT claims
      await clerkClient.users.updateUserMetadata(clerkUserId, {
        publicMetadata: { ...existingMeta, role },
      });
    }

    // Upsert local user record
    const existing = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.clerkId, clerkUserId));

    let user;
    if (existing.length > 0) {
      [user] = await db
        .update(usersTable)
        .set({ role: role as "fan" | "staff" | "admin" })
        .where(eq(usersTable.clerkId, clerkUserId))
        .returning();
    } else {
      [user] = await db
        .insert(usersTable)
        .values({
          clerkId: clerkUserId,
          username,
          role: role as "fan" | "staff" | "admin",
        })
        .returning();
    }

    res.json(user);
  } catch (err) {
    console.error("User sync error:", err);
    res.status(500).json({ error: "Failed to sync user" });
  }
});

// GET /users — list all users (staff only via separate RBAC; open for demo)
router.get("/users", async (_req, res) => {
  try {
    const users = await db.select().from(usersTable).orderBy(usersTable.createdAt);
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

// POST /users — create user (legacy, kept for compatibility)
router.post("/users", async (req, res) => {
  try {
    const { username, role = "fan", languagePreference } = req.body;
    if (!username) return res.status(400).json({ error: "username required" });
    const [user] = await db
      .insert(usersTable)
      .values({ username, role, languagePreference })
      .returning();
    res.status(201).json(user);
  } catch (err) {
    res.status(500).json({ error: "Failed to create user" });
  }
});

export default router;
