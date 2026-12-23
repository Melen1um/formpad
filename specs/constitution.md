# Formpad constitution

The rules every change in this repository follows, whoever writes it (a person or an AI agent).
When a task and this file disagree, this file wins; change it deliberately, in its own commit.

## 1. Spec first
- `specs/001-mvp/spec.md` says **what** we build and why. `plan.md` says **how**. `tasks.md` says **in what order**.
- No code without a task. If the work reveals the spec or plan is wrong, fix the document first, then the code.
- A task is done only when its acceptance check passes and its box in `tasks.md` is ticked in the same commit.

## 2. The first-time visitor is the user
- Build for someone who opens a link, signs in to the demo account and tries to make a form without instructions.
- Every screen must work on the first try: no dead buttons, no "coming soon", no console errors, no unhandled states.
- A smaller feature set that is finished beats a bigger one that is half done. Cut scope before cutting quality.

## 3. Correctness and safety
- Every database read or write of a form or a submission is scoped to its owner. No exceptions, no "the UI hides it".
- All input that crosses a trust boundary (server actions, route handlers, the public form) is validated on the server with the shared zod schemas, even when the client already validated it.
- One source of truth for form rules: block definitions, conditional logic and submission validation live in one pure module used by both the browser and the server.
- Secrets never enter the repository, logs or chat. `.env.example` documents the variables.

## 4. Simplicity
- Boring, well-known tools. No new dependency without a reason written in `plan.md`.
- Pure domain logic (no React, no database) is separated from UI and data access and is unit-tested.
- Prefer server components and server actions; client components only where interaction needs them.

## 5. Design
- The editor should feel like writing a document: typography first, generous whitespace, the form itself is the interface.
- Neutral palette with one accent colour. No gradients, glass effects, emoji used as icons, stock illustrations or decorative noise.
- That palette is for the app. A form belongs to its creator and may carry its own accent, background and cover, chosen from presets that keep text readable.
- Every list and page has designed empty, loading and error states.
- The public form is mobile first. Layout does not jump while loading.
- Keyboard and screen reader basics: real labels, visible focus, all actions reachable without a mouse.

## 6. Verification
- Before a task is closed: `pnpm typecheck`, `pnpm lint`, `pnpm test` pass, and the affected flow is checked in a real browser at desktop and phone width.
- The core journey (sign up, create, publish, respond, see the response) has an end-to-end test that stays green.
- Small commits, one task per commit, conventional commit messages.
