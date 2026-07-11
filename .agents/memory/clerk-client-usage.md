---
name: Clerk Client Usage
description: How to correctly use clerkClient from @clerk/express v2 — a common gotcha.
---

## Rule
`clerkClient` exported from `@clerk/express` v2 is a **pre-built singleton instance**, not a factory function.

```ts
// WRONG — throws "TypeError: clerkClient is not a function"
const user = await clerkClient().users.getUser(id);

// CORRECT
const user = await clerkClient.users.getUser(id);
```

**Why:** In @clerk/express v2, the package exports a pre-configured client using env vars automatically. Calling it as a function (as in v1 or other Clerk packages) throws a TypeError.

**How to apply:** Any time you need to call Clerk admin APIs server-side (get user, update metadata, etc.), import `clerkClient` and use it directly as an object — no parentheses.
