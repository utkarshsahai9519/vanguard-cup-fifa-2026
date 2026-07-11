---
name: AI Provider
description: Which AI provider is wired into the concierge and allocator routes, and why.
---

## Current provider: Anthropic
- Model: `claude-haiku-4-5` (fast, cheap, well-suited for stadium FAQ)
- Key: `ANTHROPIC_API_KEY` secret
- Client: `artifacts/api-server/src/lib/anthropic.ts`

## Why Anthropic (not OpenAI)
The `OPENAI_API_KEY` ran out of quota (429 insufficient_quota). Switched to Anthropic.
Replit AI Integrations for Anthropic was not available (account upgrade required), so a direct API key was used instead.

**How to apply:** If the chatbot stops working with 401/429, check ANTHROPIC_API_KEY is still valid. Do NOT revert to openai.ts.
