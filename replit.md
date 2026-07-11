# Vanguard Cup: FIFA 2026 Smart Stadium Operations & Fan Experience Hub

A GenAI-enabled, auth-gated full-stack app for FIFA World Cup 2026 stadium operations. Fans get a multilingual AI concierge, interactive wayfinding, and seat booking. Staff get a real-time command center with telemetry, incident reporting, and AI resource allocation.

## Run & Operate

- `pnpm --filter @workspace/vanguard-cup run dev` — frontend (Vite dev server, port from env)
- `pnpm --filter @workspace/api-server run dev` — API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from `openapi.yaml`
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)

## Required environment variables

- `DATABASE_URL` — PostgreSQL connection string
- `ANTHROPIC_API_KEY` — Anthropic API key for AI concierge, allocator, and incident analysis
- `CLERK_PUBLISHABLE_KEY` — Clerk publishable key
- `CLERK_SECRET_KEY` — Clerk secret key
- `VITE_CLERK_PUBLISHABLE_KEY` — Same as `CLERK_PUBLISHABLE_KEY`, exposed to the Vite frontend
- `SESSION_SECRET` — Express session/cookie secret

See `.env.example` for a template.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS v4 + Wouter + Framer Motion + Recharts
- API: Express 5
- Auth: Clerk (Google OAuth + email/password) with RBAC (fan / staff / admin)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- AI: Anthropic `claude-haiku-4-5` (direct SDK)
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for all API contracts
- `lib/db/src/schema/` — Drizzle tables: users, stadium_zones, incidents, mock_telemetry, seat_bookings
- `artifacts/api-server/src/routes/` — Express handlers (zones, incidents, telemetry, users, bookings, ai)
- `artifacts/api-server/src/lib/anthropic.ts` — Anthropic client singleton
- `artifacts/vanguard-cup/src/pages/` — React pages (fan/*, staff/*)
- `artifacts/vanguard-cup/src/App.tsx` — Clerk provider, auth guards, routing
- `lib/api-client-react/src/generated/` — Generated React Query hooks (do not edit)
- `lib/api-zod/src/generated/` — Generated Zod schemas for server validation (do not edit)
- `README.md` — Public-facing project documentation
- `.env.example` — Template for all required environment variables

## Architecture decisions

- OpenAPI-first: all API contracts defined in `openapi.yaml`, hooks and Zod schemas auto-generated via Orval.
- AI routes use Anthropic (switched from OpenAI after quota exhaustion on the original key).
- Authentication is Clerk-based with role-based access control; staff routes are guarded both server-side and client-side.
- User roles are JIT-provisioned via `POST /api/users/sync` on first sign-in; staff emails (`staff@vanguard26.com`, `ops@vanguard26.com`, `security@vanguard26.com`) are auto-assigned the `staff` role.
- Telemetry is mock data seeded at startup; a real deployment would stream from sensors.
- Seat booking is implemented with direct `fetch` + TanStack Query rather than generated OpenAPI hooks.

## Product

- **Fan Experience Hub** (`/fan`): Multilingual AI concierge, live match countdown, zone pulse, fan poll
- **Fan Wayfinding** (`/fan/wayfinding`): Interactive SVG stadium map with animated routes and step-by-step directions per zone
- **Seat Booking** (`/fan/booking`): Interactive 5-section seat map with selection, booking, and ticket management
- **Staff Dashboard** (`/staff`): Live telemetry, zone alerts, open incident feed — polls every 30s
- **Incident Reporter** (`/staff/incidents`): AI auto-categorizes, assigns priority, suggests action
- **Smart Allocator** (`/staff/allocator`): Generates a volunteer/resource allocation plan from live state
- **Telemetry Detail** (`/staff/telemetry`): Per-zone metric charts with Recharts

## User preferences

_Reserved for explicit user instructions worth remembering across sessions._

## Gotchas

- After any OpenAPI spec change, run `pnpm --filter @workspace/api-spec run codegen` before touching frontend or backend code.
- The API server must be rebuilt (`pnpm run build`) after route changes before the changes take effect in dev mode.
- Do not inline request bodies in the OpenAPI spec — always `$ref` named component schemas to avoid Orval TS2308 collisions.
- `@clerk/express` v2 exports `clerkClient` as a pre-built instance, not a factory function. Never call `clerkClient()` — use `clerkClient.users.getUser(...)` directly.
- In Replit, the `CLERK_PUBLISHABLE_KEY` console warning is expected and harmless in development.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
- GitHub repo: https://github.com/utkarshsahai9519/vanguard-cup-fifa-2026
