import { clerkClient } from "@clerk/express";
import { db } from "@workspace/db";
import { usersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const STAFF_DEMO_EMAILS = [
  "staff@vanguard26.com",
  "ops@vanguard26.com",
  "security@vanguard26.com",
];

const DEMO_PASSWORD = "Vanguard2026!";

export async function seedDemoStaff() {
  if (process.env.SEED_STAFF_ON_STARTUP !== "true") return;

  const password = process.env.STAFF_DEMO_PASSWORD || DEMO_PASSWORD;

  for (const email of STAFF_DEMO_EMAILS) {
    try {
      const existing = await clerkClient.users.getUserList({ emailAddress: [email] });
      if (existing.data.length > 0) {
        const user = existing.data[0];
        const meta = (user.publicMetadata as Record<string, unknown>) ?? {};
        if (meta.role !== "staff" && meta.role !== "admin") {
          await clerkClient.users.updateUserMetadata(user.id, {
            publicMetadata: { ...meta, role: "staff" },
          });
        }
        const localExisting = await db
          .select()
          .from(usersTable)
          .where(eq(usersTable.clerkId, user.id));
        if (localExisting.length === 0) {
          await db.insert(usersTable).values({
            clerkId: user.id,
            username: email.split("@")[0],
            role: "staff",
          });
        }
        continue;
      }

      const clerkUser = await clerkClient.users.createUser({
        emailAddress: [email],
        password,
        publicMetadata: { role: "staff" },
      });

      await db.insert(usersTable).values({
        clerkId: clerkUser.id,
        username: email.split("@")[0],
        role: "staff",
      });
    } catch (err) {
      console.error(`Failed to seed staff account ${email}:`, err);
    }
  }

  // Remove the accidental utkarsh@vanguard26.com account if it exists
  try {
    const utkarshList = await clerkClient.users.getUserList({
      emailAddress: ["utkarsh@vanguard26.com"],
    });
    for (const u of utkarshList.data) {
      await clerkClient.users.deleteUser(u.id);
      await db.delete(usersTable).where(eq(usersTable.clerkId, u.id));
    }
  } catch (err) {
    console.error("Failed to clean up utkarsh@vanguard26.com:", err);
  }
}
