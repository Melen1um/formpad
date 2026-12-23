# Formpad

Forms that feel like writing a document. A simplified Tally-style form builder, built as a working MVP.

**Live:** https://formpad-app.vercel.app
**Demo account:** press **Try the demo account** on the sign-in page (one click, no password), or create your own account in a few seconds. Everyone shares the demo account, so its password and profile cannot be changed, and **Restore example forms** on its dashboard brings the examples back.

![The editor](public/shots/editor.png)

## What it is

Creating a form should take minutes, not a tour of settings panels. In Formpad a form is a page of text: you type a question and press Enter, or type `/` to pick a question type. You publish, share one link, and read the answers in one place.

The respondent side is just as plain: no account, works on a phone, long forms split into steps, follow-up questions appear only when they apply.

## Try it in two minutes

1. Open the live link and press **Try the demo account**. Four example forms are waiting: two live, one closed, one draft.
2. Open **How was your order?** and look at **Results**: a summary per question and every response in a table, with CSV export.
3. Go back to **Your forms** and press **New form**. Take a template, or a blank form: click a block, or type a question and Enter. `Your role /drop` and Enter adds a dropdown.
4. Press **Design** and pick a colour and a cover. Press **Publish**.
5. Open the link in a private window and answer it. The response appears in **Results**.

## Features and why these

| Built | Why |
|---|---|
| Document-style editor: inline editing, `/` menu, `+` insert, drag and keyboard reordering, undo and redo, autosave | This is the product. If writing a form does not feel fast, nothing else matters. |
| Six templates and a "Design" panel with colours, backgrounds and covers | A blank page is the hardest start, and people share a form only when it looks like theirs. Presets instead of uploads: every combination stays readable, and nobody can post an image to the shared demo. |
| 9 question types (short and long answer, email, number, date, rating, single choice, checkboxes, dropdown) plus heading, text and page break | Covers the large majority of real forms (feedback, registration, applications) without becoming a survey tool. |
| Draft and published versions, "Publish changes", close and reopen | Editing a live form must never break it for people who are filling it in. |
| Public form with steps, validation in the browser and again on the server, thank-you screen, bot honeypot | The respondent experience decides whether a form gets answers at all. |
| Conditional logic ("show this question only if...") | What separates a form builder from a static HTML form; the most requested Tally feature. |
| Results: views, responses, completion rate, summary per question, table with detail view, CSV and CSV for Excel | The creator's first question after sharing is "what did people say?". The Excel variant uses semicolons, because Excel in French or German locales opens comma files as one column. |
| Embed snippet that sizes itself | Forms usually live on someone's site, not on ours. |
| Email and password accounts, demo account | Forms belong to someone; the demo account shows a lived-in product in one click. |

Not built on purpose: payments and plans (out of scope), file uploads, integrations, teams. See "What I would add next".

## How it works

```
Browser
  Creator app (/forms/...)   -> server actions ->  src/server  (session check, owner-scoped queries)
  Public form (/f/[slug])    -> server action  ->        |
  Auth (/api/auth/*)         -> Better Auth    ->        v
                                                   PostgreSQL (Neon)
  src/lib/forms: one pure module for block types, logic, validation, results and CSV,
  used by the editor, the public form and the server alike.
```

- **One source of truth for form rules.** The same zod schemas and functions validate in the browser and on the server. The server never trusts the client: it reloads the published form, recomputes which questions are visible, validates every answer and stores a snapshot of each question's label, so results stay readable after edits.
- **Owner scoping everywhere.** Every query for a form or a response filters by the signed-in owner; another user's form id answers 404 (covered by an end-to-end test).
- **Autosave** sends one request at a time, retries network failures with backoff, stops and explains when retrying cannot help (deleted form, lost session), and flushes when you leave the editor.
- **Reopening a form** always starts from the newest version: the browser may hand the editor an old copy of the page, so it is compared with what this tab saved last.
- **Publishing** saves first, then copies the stored draft to the published version in one locked transaction.

Stack: Next.js 16 (App Router, server actions), React 19, TypeScript, Tailwind CSS 4, Radix primitives, dnd-kit, Drizzle ORM, PostgreSQL (Neon), Better Auth, zod, Vitest, Playwright. Hosted on Vercel (Frankfurt) with Neon (Frankfurt).

## How it was built

The code, the spec and the tests were written by an AI agent (Claude Code). My part was the direction and the scope, approving the spec before any code was written, and the decisions that need a person: where to build, what to make public, accepting the database provider's terms. Independent review agents checked the code three times.

1. **Spec first.** [`specs/`](specs) holds the constitution (rules), the spec (what and why, with acceptance criteria), the plan (how) and the task list. Every commit names its task.
2. **Agent configuration.** [`CLAUDE.md`](CLAUDE.md) tells the agent what to read, the code rules and the definition of done.
3. **Independent reviews.** After P0, before the first release and after the last features, a separate review agent with a fresh context read the code against the spec. The first review found an open redirect (`/\t/evil.com`), an autosave gap on in-app navigation and a publish race. The final review found a second redirect variant (`/.//evil.com`), an autosave queue disabled by React StrictMode in development, and embeds that grew but never shrank. A third one, after templates and design were added, found that a question deleted by mistake could not be brought back, which is why the editor has undo. Each review's findings were fixed in one commit with tests.
4. **Verification.** 104 unit tests for the form logic, autosave, undo, draft memory, templates and the contrast of every design; Playwright end-to-end tests of the full journey, templates and design, a small screen and layout stability in Chromium, WebKit and on an iPhone viewport; the same suite runs against the live site (`pnpm test:live`). Lighthouse on the live site, mobile profile: performance 97-100, accessibility 100, best practices 100, layout shift 0.

Session logs, with an English summary of how the work was directed, are in [`docs/agent-logs`](docs/agent-logs).

## What I would add next

An AI draft (describe the form in a sentence, get an editable first version) is already built and tested, but switched off on the live site until model billing is set up. After that, in order of value for a real launch:

1. **Email notification on new responses**, then webhooks and a Google Sheets sync. Creators should not have to check the dashboard.
2. **Password reset and email verification** (needs an email provider; left out of the MVP on purpose).
3. **Rate limiting and a captcha option on public forms.** Today there is a honeypot; sign-in already has database-backed rate limiting.
4. **File upload question**, and with the same storage your own logo and cover image.
5. **Drop-off analytics**: where respondents stop in multi-step forms, using partial submissions.
6. **Custom domains**, then **team workspaces** with roles.

## Run locally

Requirements: Node 22, pnpm, PostgreSQL 16.

```bash
cp .env.example .env          # fill in DATABASE_URL, BETTER_AUTH_SECRET, DEMO_PASSWORD
createdb formpad_dev
pnpm install
pnpm db:migrate
pnpm db:seed                  # demo account with example forms
pnpm dev
```

Checks:

```bash
pnpm typecheck && pnpm lint && pnpm test
createdb formpad_test && pnpm test:e2e   # production build on port 3100, separate database
LIVE_URL=https://formpad-app.vercel.app pnpm test:live   # smoke run on a deployment, signs up throwaway accounts
```

Deploy: a Vercel project with a Neon database from the Vercel Marketplace (it sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`), plus `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `DEMO_EMAIL` and `DEMO_PASSWORD`. The build command `pnpm build:vercel` applies migrations before `next build`; run `pnpm db:seed` once against the new database for the demo account.

## Project layout

```
specs/                 constitution, spec, plan, tasks
src/lib/forms/         pure domain logic + unit tests
src/server/            database schema, auth, owner-scoped data access, server actions
src/features/          editor, public form, results, share, settings, dashboard
src/app/               routes
e2e/                   Playwright tests
scripts/               migrate, seed, screenshots
```
