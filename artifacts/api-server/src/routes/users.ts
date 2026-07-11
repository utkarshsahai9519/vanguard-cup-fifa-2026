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

// POST /users/staff-signup — creates a new Clerk user with staff role
router.post("/users/staff-signup", async (req, res) => {
  try {
    const { email, password, firstName, accessCode } = req.body as {
      email?: string;
      password?: string;
      firstName?: string;
      accessCode?: string;
    };

    if (!email || typeof email !== "string" || !email.includes("@")) {
      return res.status(400).json({ error: "A valid email address is required" });
    }
    if (!password || typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters" });
    }

    // Optional gate: if STAFF_SIGNUP_CODE is set, require it to match
    const requiredCode = process.env.STAFF_SIGNUP_CODE;
    if (requiredCode && requiredCode !== accessCode) {
      return res.status(403).json({ error: "Invalid staff access code" });
    }

    // Create the user in Clerk with the staff role baked into public metadata
    const clerkUser = await clerkClient.users.createUser({
      emailAddress: [email],
      password,
      firstName: firstName || undefined,
      publicMetadata: { role: "staff" },
    });

    // Upsert local user record so the staff role is reflected in our DB too
    const username = firstName || email.split("@")[0];
    const existing = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.clerkId, clerkUser.id));

    let user;
    if (existing.length > 0) {
      [user] = await db
        .update(usersTable)
        .set({ role: "staff", username })
        .where(eq(usersTable.clerkId, clerkUser.id))
        .returning();
    } else {
      [user] = await db
        .insert(usersTable)
        .values({
          clerkId: clerkUser.id,
          username,
          role: "staff",
        })
        .returning();
    }

    res.status(201).json({ message: "Staff account created", userId: clerkUser.id, user });
  } catch (err: any) {
    console.error("Staff signup error:", err);

    // Surface Clerk validation errors (e.g. email already exists, weak password)
    if (err && Array.isArray(err.errors)) {
      const messages = err.errors.map((e: any) => e.message || e.longMessage || JSON.stringify(e)).join("; ");
      const code = err.errors[0]?.code;
      const status = code === "form_identifier_exists" ? 409 : 400;
      return res.status(status).json({ error: messages });
    }

    res.status(500).json({ error: "Failed to create staff account" });
  }
});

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
