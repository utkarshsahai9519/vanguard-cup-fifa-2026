# Contributing to Vanguard Cup

Thanks for your interest in improving Vanguard Cup!

## Development workflow

1. Install dependencies: `pnpm install`
2. Copy `.env.example` to `.env` and fill in your credentials
3. Run the API server and frontend in separate terminals
4. Type-check before committing: `pnpm run typecheck`

## OpenAPI-first rule

If you change any request/response shape, update `lib/api-spec/openapi.yaml` first, then run:

```bash
pnpm --filter @workspace/api-spec run codegen
```

Do not hand-edit files inside `lib/api-client-react/src/generated/` or `lib/api-zod/src/generated/`.

## Database changes

Add new tables in `lib/db/src/schema/` and export them from `lib/db/src/schema/index.ts`. Apply schema changes with:

```bash
pnpm --filter @workspace/db run push
```

## Auth & RBAC

- New users default to `fan`
- Staff accounts are granted via `staff@vanguard26.com`, `ops@vanguard26.com`, or `security@vanguard26.com`
- Always guard sensitive routes both server-side (`requireStaff`) and client-side (`StaffGuard`)

## Secrets

Never commit secrets. Use `.env.example` as the template and keep real values in environment variables or Replit Secrets.
