---
name: DB Schema Notes
description: Schema change workflow and gotchas for this project.
---

## Schema push
`drizzle-kit push` requires a TTY and will prompt interactively for destructive operations (e.g. adding UNIQUE to a populated column). In non-interactive shells, use `executeSql` via CodeExecution to apply changes directly.

## seat_bookings unique constraint
The UNIQUE on `(section, row_label, seat_number, match_id, status)` prevents double-booking. This means a seat can be re-booked after cancellation (status='cancelled' row stays, a new 'confirmed' row is inserted).

**Why:** Status is in the unique key so cancellations don't permanently block re-booking the same seat.

## users.clerk_id
Added `clerk_id text UNIQUE` column. Existing seeded rows have NULL clerk_id (that's fine — they're demo data, not real Clerk users).
