# Security Policy

## Reporting a vulnerability

If you discover a security issue in this project, please open a private GitHub issue or email the repository owner directly. Do not disclose security problems publicly until they are resolved.

## Secrets handling

- All secrets are referenced via environment variables, never hardcoded in source.
- See `.env.example` for the required variables.
- Keep `ANTHROPIC_API_KEY`, `CLERK_SECRET_KEY`, `DATABASE_URL`, and `SESSION_SECRET` private.
