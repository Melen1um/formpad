# Formpad: agent instructions

Formpad is a document-style form builder (a simplified Tally).
Everything in this repository (code, comments, docs, commit messages) is in English.

## Source of truth
Read before any work, in this order:
1. `specs/constitution.md`: non-negotiable rules.
2. `specs/001-mvp/spec.md`: what we build (scope P0 / P1 / P2, acceptance criteria).
3. `specs/001-mvp/plan.md`: how (stack, data model, flows, layout).
4. `specs/001-mvp/tasks.md`: the next unticked task is the only thing to work on.

If the code needs to differ from the plan, update `plan.md` (and say why) before writing the code.
Do not build P1 items before the P0 review, and never build P2 items.

## Commands
```
pnpm dev            # uses formpad_dev; run on a free port, e.g. pnpm dev --port 3200
pnpm typecheck
pnpm lint
pnpm test           # Vitest, pure logic in src/lib
pnpm test:e2e       # Playwright against a production build on formpad_test, port 3100
pnpm db:generate    # drizzle-kit generate after schema changes
pnpm db:migrate
pnpm db:seed        # demo account and example data (idempotent)
```
Local Postgres 16 runs via Homebrew on the default socket. Never point local commands at the production database.

## Code rules
- TypeScript strict, no `any`, no non-null assertions to silence errors.
- Domain logic lives in `src/lib/forms` and stays pure (no React, no database, no Next imports). Add a unit test with every function.
- Database access only through `src/server/*`. Every form or submission query filters by the owner. Every server action starts with `requireUser()` (except the public `submitResponse` and `recordView`) and validates input with the shared zod schemas.
- Server components by default; `"use client"` only for interactive parts, as low in the tree as possible.
- No new dependency unless `plan.md` lists it or you add it there with a reason.
- Errors shown to people are short and human; details go to the server log.

## UI rules
- Follow constitution section 5. The editor looks like a document, not a settings panel.
- Design every state: empty, loading (skeletons with fixed size, no layout shift), error, disabled, focus.
- Check every UI change in the browser at 1440 px and 390 px, and in WebKit for layout-sensitive changes. No console errors.
- Copy is short and concrete. No marketing filler, no exclamation marks, no emoji.

## Definition of done (per task)
1. Acceptance "Check" line of the task verified.
2. `pnpm typecheck && pnpm lint && pnpm test` green; `pnpm test:e2e` green once it exists.
3. Box ticked in `tasks.md`.
4. One commit: `feat(T06): editor canvas` style (conventional commits, task id in scope).

## Secrets
Never print, commit or paste secrets. `.env` is local only; `.env.example` lists names without values. Production values live in Vercel.
