---
name: RBAC & User Sync
description: How roles (fan/staff/admin) are managed across Clerk and local DB.
---

## Role storage
- Clerk `publicMetadata.role` is the source of truth in the browser (available in JWT claims).
- Local `users` table has a `role` column + `clerk_id` column for cross-reference.
- Both are kept in sync via `POST /api/users/sync`.

## JIT provisioning flow
1. Frontend calls `POST /api/users/sync` (with credentials) immediately after sign-in (`UserSync` component in App.tsx).
2. Server calls `clerkClient().users.getUser(clerkUserId)` to get email.
3. If email matches `STAFF_EMAILS` set (staff@vanguard26.com, ops@vanguard26.com, security@vanguard26.com), role = "staff"; else "fan".
4. Role written to Clerk `publicMetadata` AND local DB upsert.

## Frontend RBAC
- `StaffGuard` component in App.tsx reads `user.publicMetadata.role` — redirects to `/` if not staff/admin.
- Staff demo: sign in with `staff@vanguard26.com` to get staff role.
- Home page shows Command Center card only when `role === "staff" || role === "admin"`.

**Why:** Clerk publicMetadata is the fast path (no extra API call); local DB is for server-side joins and audit.
