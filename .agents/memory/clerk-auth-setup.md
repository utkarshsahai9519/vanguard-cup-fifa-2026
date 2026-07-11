---
name: Clerk Auth Setup
description: Replit-managed Clerk wired into Vanguard Cup — key facts for future sessions.
---

## Status
Clerk provisioned via `setupClerkWhitelabelAuth()`. App ID: `app_3GMsFjZpJzOZkqpkGy113BCDVvU`.
Secrets auto-set: `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PUBLISHABLE_KEY`.

## What's wired
- `artifacts/api-server/src/app.ts` — `clerkProxyMiddleware` mounted before body parsers, then `clerkMiddleware` using `publishableKeyFromHost`.
- `artifacts/api-server/src/middlewares/auth.ts` — `requireAuth` and `requireStaff` helpers using `getAuth(req)`.
- `artifacts/vanguard-cup/src/App.tsx` — `ClerkProvider` with canonical `publishableKeyFromHost` + `proxyUrl`, branded Mission Control appearance (dark navy + cyan), sign-in/sign-up routes at `/sign-in/*?` and `/sign-up/*?`.
- `artifacts/vanguard-cup/src/index.css` — `@layer theme, base, clerk, components, utilities;` before `@import 'tailwindcss'`, plus `@import '@clerk/themes/shadcn.css'`.
- `artifacts/vanguard-cup/vite.config.ts` — `tailwindcss({ optimize: false })` required for Clerk themes in prod.
- `public/logo.svg` — branded V2026 logo used in Clerk sign-in/sign-up pages.

## Login methods
Google OAuth + Email/Password. Phone OTP is NOT supported by Replit-managed Clerk.

**Why:** Replit-managed Clerk does not support SMS/phone sign-in as of July 2026.

## Dev key warning
Console will always show "Clerk has been loaded with development keys" in dev. This is expected — do NOT treat as an error.
