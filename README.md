<div align="center">

# 🏟️ Vanguard Cup — FIFA 2026 Smart Stadium Operations Hub

**A full-stack, AI-powered match-day experience for fans + real-time operations command center for stadium staff.**

[![React](https://img.shields.io/badge/Frontend-React_18-61DAFB?logo=react)](https://react.dev)
[![Vite](https://img.shields.io/badge/Build-Vite-646CFF?logo=vite)](https://vitejs.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript)](https://www.typescriptlang.org)
[![Express](https://img.shields.io/badge/API-Express_5-000000?logo=express)](https://expressjs.com)
[![Tailwind](https://img.shields.io/badge/Styles-Tailwind_4-06B6D4?logo=tailwindcss)](https://tailwindcss.com)
[![pnpm](https://img.shields.io/badge/Monorepo-pnpm-F69220?logo=pnpm)](https://pnpm.io)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](./LICENSE)

</div>

---

## ✨ What it does

Vanguard Cup is a multi-persona application built for the FIFA 2026 World Cup. It gives **fans** a beautiful match-day companion and gives **stadium staff** a live command center to monitor crowds, incidents, and allocate resources.

### 🎟️ Fan Experience
- **AI Concierge** — multilingual assistant (English, Español, Français, العربية, Português, Deutsch, 中文) for food, gates, facilities, and more
- **Live Zone Pulse** — real-time crowd density and wait times per stadium zone
- **Interactive Wayfinding** — tap any zone on the SVG stadium map to see an animated route + step-by-step walking directions
- **Seat Booking** — interactive seat map, select your section and seat, view tickets, cancel if needed
- **Match Countdown** — live ticking countdown to the WC 2026 Final
- **Fan Poll** — vote for the winning team, persisted locally

### 🎧 Staff Command Center
- **Live Dashboard** — telemetry grid, zone alerts, incident feed, match countdown
- **Incident Reporter** — submit incidents, auto-categorize with AI, assign priority
- **Smart Allocator** — ask the AI how to deploy staff/volunteers based on live stadium state
- **Telemetry Charts** — per-zone metric trends with Recharts
- **RBAC** — staff access gated by role, fans are blocked from staff routes

---

## 🧱 Architecture

```
workspace/
├── artifacts/
│   ├── vanguard-cup/          # React + Vite frontend (public fan/staff UI)
│   ├── api-server/            # Express API + AI routes
│   └── mockup-sandbox/        # Component preview sandbox
├── lib/
│   ├── api-spec/              # OpenAPI spec (single source of truth)
│   ├── api-client-react/      # Generated React Query hooks
│   ├── api-zod/               # Generated Zod schemas
│   └── db/                    # Drizzle ORM schemas + client
├── package.json
├── pnpm-workspace.yaml
└── README.md
```

- **OpenAPI-first** — API contracts defined in `lib/api-spec/openapi.yaml`, hooks and Zod schemas auto-generated via Orval
- **pnpm workspaces** — shared libraries under `lib/`, runnable apps under `artifacts/`
- **Authentication** — Clerk (Google OAuth + email/password) with role-based access control
- **Database** — PostgreSQL with Drizzle ORM
- **AI** — Anthropic Claude (concierge + allocator + incident analysis)

---

## 🚀 Getting started

### Prerequisites

- [Node.js 22+](https://nodejs.org) (the project is developed on Node 24)
- [pnpm](https://pnpm.io/installation)
- PostgreSQL database
- Clerk account + Anthropic API key

### 1. Clone & install

```bash
git clone https://github.com/utkarshsahai9519/vanguard-cup-fifa-2026.git
cd vanguard-cup-fifa-2026
pnpm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

```env
# Database
DATABASE_URL=postgresql://user:password@host:5432/dbname

# Clerk
CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
VITE_CLERK_PUBLISHABLE_KEY=pk_test_...

# AI
ANTHROPIC_API_KEY=sk-ant-...

# Session
SESSION_SECRET=change_me_to_a_random_32_char_string
```

### 3. Push the database schema

```bash
pnpm --filter @workspace/db run push
```

> If Drizzle prompts interactively for destructive changes, you can also use `pnpm --filter @workspace/db run push-force` in a non-interactive environment.

### 4. Run the app

```bash
# Terminal 1 — API server
pnpm --filter @workspace/api-server run dev

# Terminal 2 — Frontend
pnpm --filter @workspace/vanguard-cup run dev
```

Then open the frontend URL shown in the terminal (the Vite dev server prints it).

---

## 🧪 Useful scripts

| Script | Description |
|--------|-------------|
| `pnpm run typecheck` | Type-check all workspace packages |
| `pnpm run build` | Type-check + build all packages |
| `pnpm --filter @workspace/api-spec run codegen` | Regenerate React Query hooks & Zod schemas from `openapi.yaml` |
| `pnpm --filter @workspace/db run push` | Push DB schema changes |

---

## 🔐 Roles & demo access

| Role | How to get it |
|------|---------------|
| `fan` | Default role for all new users |
| `staff` | Create an account at `/staff/sign-up`, or sign in with the demo staff accounts below |
| `admin` | Assign manually in Clerk public metadata or DB |

Staff routes are guarded both client-side and server-side.

### Demo staff credentials

When `SEED_STAFF_ON_STARTUP=true` is set, the server auto-creates three verified staff accounts on startup (no OTP):

| Email | Password |
|-------|----------|
| `staff@vanguard26.com` | `Vanguard2026!` (or `STAFF_DEMO_PASSWORD`) |
| `ops@vanguard26.com` | `Vanguard2026!` (or `STAFF_DEMO_PASSWORD`) |
| `security@vanguard26.com` | `Vanguard2026!` (or `STAFF_DEMO_PASSWORD`) |

These accounts are created directly via the Clerk Backend API, so the email addresses are verified and **email/OTP verification is not required** to sign in.

---

## 🗺️ Routes

| Route | Who | What |
|-------|-----|------|
| `/` | Everyone | Landing page with role-aware cards |
| `/sign-in`, `/sign-up` | Guests | Clerk-powered branded access terminal |
| `/staff/sign-up` | Guests | Create a Command Center (staff) account |
| `/fan` | Fans | Fan experience hub (AI concierge, countdown, zone pulse) |
| `/fan/wayfinding` | Fans | Interactive stadium map + route directions |
| `/fan/booking` | Fans | Seat booking with SVG stadium grid |
| `/staff` | Staff only | Live dashboard command center |
| `/staff/incidents` | Staff only | AI-powered incident reporter |
| `/staff/allocator` | Staff only | AI resource allocator |
| `/staff/telemetry` | Staff only | Zone metric charts |

---

## 📁 Where things live

| Path | Responsibility |
|------|----------------|
| `lib/api-spec/openapi.yaml` | API contract (OpenAPI) |
| `lib/db/src/schema/` | Drizzle tables: users, stadium_zones, incidents, telemetry, seat_bookings |
| `artifacts/api-server/src/routes/` | Express handlers: zones, incidents, telemetry, users, bookings, ai |
| `artifacts/api-server/src/lib/anthropic.ts` | Anthropic SDK client singleton |
| `artifacts/vanguard-cup/src/pages/` | React pages: fan/* and staff/* |
| `artifacts/vanguard-cup/src/App.tsx` | Clerk provider, auth guards, routing |
| `lib/api-client-react/src/generated/` | Orval-generated React Query hooks (do not edit) |
| `lib/api-zod/src/generated/` | Orval-generated Zod schemas (do not edit) |

---

## 🎨 Design

- **Mission Control** aesthetic — deep navy, electric cyan, glass cards
- **Tailwind CSS v4** with custom color tokens (`primary`, `card`, `border`, `success`, `warning`, `destructive`)
- **Framer Motion** for animations, route transitions, and density bars
- **Clerk appearance** fully customized to match the brand

---

## 🛡️ Security & secrets

- No secrets are committed to the repository. See `.env.example` for the required variable names.
- Clerk publishable/secret keys, database connection strings, session secrets, and the Anthropic API key must be supplied at runtime.
- For Replit, set these as environment variables via the Secrets tool.

---

## 🤝 Contributing

1. Fork the repo and create a feature branch
2. Run `pnpm run typecheck` before opening a PR
3. After OpenAPI changes, run `pnpm --filter @workspace/api-spec run codegen`
4. Keep generated files under `lib/api-client-react/src/generated/` and `lib/api-zod/src/generated/` untouched

---

## 📄 License

MIT — see [LICENSE](./LICENSE).

---

<div align="center">
  Built for the FIFA 2026 World Cup fan experience.
</div>
