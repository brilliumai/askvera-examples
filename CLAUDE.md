# askvera-examples — guardrails and map

Partner integration examples: working code that partners download to integrate with the AskVet API. Two examples: a full chat integration (askVERA) and a server-to-server login flow (partner-integration).

**This file is for any Claude Code session in this repo.** It carries guardrails and a map.

## Guardrails

- **NEVER promote to production** without explicit approval. Engineers may commit, push, and deploy through staging (dev and staging) — this is the normal workflow.
- **NEVER remove fields** (API response fields, config properties) without explicit permission — partners depend on the shape of this code.
- **Secrets come from environment variables only.** `.env` files are gitignored. Never hardcode credentials in example code — partners will copy it.
- **Never force push** to `develop` or `main`. Never bypass pre-commit hooks (`--no-verify`). Never run destructive git operations (`reset --hard`, `checkout .`, `clean -fd`) on uncommitted work without asking.
- **This repo uses npm** — not Yarn. This is the only AskVet repo that uses npm.
- **Examples must stay in sync with API changes.** When askvera-api behavior changes, verify these examples still work.
- **Generated zip is partner-facing.** The built zip is available in API Swagger docs for partner download. Code quality, documentation, and error handling must be production-grade.

## Map

| Example                | Stack                                              | Purpose                                                                                                            |
| ---------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `askVERA/`             | Node.js + Express (server) + React + Vite (client) | Full chat integration: OAuth 2.0 token exchange, WebSocket real-time chat, image uploads, live vet escalation, NPS |
| `partner-integration/` | Node.js (server only)                              | Server-to-server login: partner login token flow, direct user redirect to AskVERA                                  |

Both examples include Playwright E2E tests.
