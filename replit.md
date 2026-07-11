# Vanguard Cup: FIFA 2026 Smart Stadium Operations & Fan Experience Hub

A GenAI-enabled full-stack app for FIFA World Cup 2026 stadium operations. Two personas: **fans** get an AI concierge and wayfinding; **stadium staff** get a real-time command center with telemetry, incident reporting, and AI resource allocation.

## Run & Operate

- `pnpm --filter @workspace/vanguard-cup run dev` — frontend (port from env)
- `pnpm --filter @workspace/api-server run dev` — API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `OPENAI_API_KEY` — OpenAI key for AI features (concierge, incident analysis, allocator)

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + Tailwind CSS + Wouter router + Framer Motion + Recharts
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- AI: OpenAI `gpt-4o-mini` (direct SDK, not Replit integration)
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for all API contracts
- `lib/db/src/schema/` — Drizzle table definitions: users, stadium_zones, incidents, mock_telemetry
- `artifacts/api-server/src/routes/` — Express route handlers (zones, incidents, telemetry, users, dashboard, ai)
- `artifacts/api-server/src/lib/openai.ts` — OpenAI client singleton
- `artifacts/vanguard-cup/src/pages/` — React pages (fan/*, staff/*)
- `lib/api-client-react/src/generated/` — Generated React Query hooks (do not edit)
- `lib/api-zod/src/generated/` — Generated Zod schemas for server validation (do not edit)

## Architecture decisions

- OpenAPI-first: all API contracts defined in `openapi.yaml`, hooks and Zod schemas auto-generated via Orval.
- AI incident analysis is synchronous (not streaming) — cleaner UX for a form-submit workflow.
- Dashboard summary aggregates in SQL at request time (no caching needed at this scale).
- Telemetry is mock data seeded at startup; a real deployment would stream from sensors.
- Two-persona role selector on landing; no auth required for demo.

## Product

- **Fan Experience Hub** (`/fan`): Multilingual AI concierge (EN/ES/FR/AR/PT/DE/ZH), match schedule, zone wayfinding
- **Fan Wayfinding** (`/fan/wayfinding`): All stadium zones with density bars, wait times, and status badges
- **Staff Dashboard** (`/staff`): Live telemetry grid, zone alerts, open incident feed — polls every 30s
- **Incident Reporter** (`/staff/incidents`): Free-text incident submission → AI auto-categorizes, assigns priority, suggests action
- **Smart Allocator** (`/staff/allocator`): Chat interface → AI generates volunteer/resource allocation plan with bullet steps
- **Telemetry Detail** (`/staff/telemetry`): Per-zone metric charts using Recharts

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After any OpenAPI spec change, run `pnpm --filter @workspace/api-spec run codegen` before touching frontend or backend code.
- The API server must be rebuilt (`pnpm run build`) after route changes before the changes take effect in dev mode.
- Do not inline request bodies in the OpenAPI spec — always `$ref` named component schemas to avoid Orval TS2308 collisions.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
