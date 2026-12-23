# Tasks 001: Formpad MVP

Rules: work top to bottom, one task per commit, tick the box in the same commit.
`[P]` = can run in parallel with the other `[P]` task of the same phase (different files).
Every task ends with `pnpm typecheck && pnpm lint && pnpm test` green and the "Check" line done.

## Phase 0. Foundation

- [x] **T01 Scaffold.** Next.js 16 + TypeScript strict + Tailwind 4 + ESLint + Prettier, pnpm, `src/` layout from plan section 6, scripts `dev`, `build`, `start`, `typecheck`, `lint`, `test`, `test:e2e`, `db:generate`, `db:migrate`, `db:seed`. The repo already has `specs/` and `CLAUDE.md`: scaffold in a temporary folder and move the files in.
  Check: `pnpm dev` serves a page, `pnpm build` passes.
- [x] **T02 Database.** Drizzle + postgres.js, `forms` and `submissions` tables (plan section 3), first migration, local `formpad_dev` and `formpad_test` databases, `.env.example`.
  Check: `pnpm db:migrate` on an empty database creates all tables.
- [x] **T03 Auth.** [P] Better Auth (email + password, autoSignIn, min length 8), its tables via migration, `/api/auth/[...all]`, `requireUser()`, `proxy.ts` redirect with return URL, `/login` and `/signup` pages, sign out in the app header, "Use demo account" button.
  Check: sign up, sign out, sign in, wrong password error, redirect back after login (US1).
- [x] **T04 Form domain module.** [P] `src/lib/forms`: zod schemas and types, block registry (label, icon, defaults per type), `evaluateVisibility`, `validateSubmission`, `buildAnswerSnapshots`, `isDraftChanged`, `toCsv`, `summarize`. Unit tests for every function and block type.
  Check: `pnpm test` covers all operators, hidden required questions, every block type's validation, CSV escaping.

## Phase 1. Creator core

- [x] **T05 Dashboard.** `/forms`: list with status, responses, last edit; New form (creates and opens the editor); rename; duplicate; delete with confirmation; empty state for a new account.
  Check: all actions work and are owner scoped; another user gets 404 for a foreign form id.
- [x] **T06 Editor canvas.** `/forms/[id]` layout with tabs (Edit, Share, Results, Settings), title heading, block list, inline editing of labels, help text, placeholders, options; reducer for all edits.
  Check: every block type can be added (via `+`), edited and deleted.
- [x] **T07 Slash menu and block actions.** `/` command menu (cmdk), keyboard insert, duplicate, delete, required toggle, change type where compatible, drag and drop and keyboard reorder (dnd-kit).
  Check: US2 criteria for the menu and reorder.
- [x] **T08 Autosave.** Debounced single-flight save queue, status pill, retry with backoff, server-side validation of the definition.
  Check: rapid typing then reload loses nothing; offline shows "Not saved, retrying".
- [x] **T09 Publish, close, share.** Publish and "Publish changes", Draft / Published / Closed / Unpublished changes badges, close and reopen, Share tab with copy link and open.
  Check: US3.

**Phase 1 review:** review agent on the phase diff (owner scoping, validation, UI states). Fix findings, then demo to the human.

## Phase 2. Respondent

- [x] **T10 Public form renderer.** `/f/[slug]` from `published`: field components for every block type, steps at page breaks with progress and Back, client validation with messages, thank-you screen, not-published and closed screens, mobile-first layout, keyboard and screen reader basics.
  Check: US4 at 390 px and 1440 px; keyboard-only run.
- [x] **T11 Submit and views.** `submitResponse` server action (reload published, recompute visibility, validate, drop hidden, snapshots, honeypot), `recordView` once per browser session.
  Check: a tampered request with an invalid choice id or a missing required answer is rejected; closed form rejects.

## Phase 3. Results and settings

- [x] **T12 Results.** Stats (views, submissions, completion rate), submissions table with removed-question columns, detail drawer, delete submission with confirmation, empty state.
  Check: US5 table criteria; numbers match the database.
- [x] **T13 CSV export.** Owner-only route handler using `toCsv`.
  Check: file opens correctly in Google Sheets and Excel (Cyrillic and commas included).
- [x] **T14 Settings.** Thank-you title and message, close or reopen, delete form.
  Check: changes show on the public form after save.

**Phase 2-3 review:** review agent, fixes, human demo. P0 is complete after this review.

## Phase 4. P1 extras (only after the P0 review)

- [x] **T15 Conditional logic.** "Show if" editor on a question (only earlier questions selectable), renderer and server already use `evaluateVisibility`; moving a block above its condition source removes the condition with a toast.
  Check: US6.
- [x] **T16 Per-question summary.** Bars for choice and rating counts, answer counts for the rest, on the results page.
  Check: counts match the table.
- [x] **T17 Embed.** `?embed=1` mode without page chrome, iframe snippet with copy button on the Share tab, framing headers from plan section 5.
  Check: snippet works in a plain local HTML file and on a page served from another origin; the frame grows and shrinks with the form.

## Phase 5. Polish, quality, delivery

- [x] **T18 Landing and states.** Landing page, 404 and error pages, loading skeletons without layout shift, favicon and page titles.
  Check: every route has a designed loading, empty and error state.
- [x] **T19 Demo seed.** `scripts/seed.ts`: demo account, three realistic example forms (feedback with logic, event registration with steps, job application), 15 to 40 responses each spread over the last weeks; idempotent reset.
  Check: running it twice gives the same state.
- [x] **T20 End-to-end tests.** Playwright core journey and the foreign-form check (plan section 8), Chromium + WebKit, run against a production build on `formpad_test`.
  Check: `pnpm test:e2e` green twice in a row.
- [x] **T21 CI.** GitHub Actions: install, typecheck, lint, unit, build, e2e with a Postgres 16 service.
  Check: green run on GitHub.
- [x] **T22 Final review.** Fresh review agent on the whole codebase against spec and constitution; accessibility and performance pass (Lighthouse on the public form, mobile).
  Check: no open high-severity findings; Lighthouse 90+ performance and accessibility.
- [x] **T23 Deploy.** Public GitHub repo, Vercel project (region `fra1`), Neon database in Frankfurt (needs the account owner's approval), env variables, migrations in build, seed production, smoke test of the core journey on the live URL at desktop and phone width.
  Check: the e2e journey passes against the live URL.
- [x] **T24 Documentation.** README (what it is, how it works, features and why, what next, how to run locally, architecture), demo access, export of the AI agent session logs checked for secrets and private data.
  Check: a person with only the README and the link can try everything.

## Phase 6. Recheck before release

- [x] **T25 Fixes from a full walk through the product.** The `/` menu scrolls into view when the add line is at the bottom of the screen; "page break" is found in the menu; the public link field keeps its height on a phone; summary bars share one scale; the condition row fits a phone; the core e2e test waits for the focus move after a validation error (it could type into the wrong field).
  Check: `small-screen.spec.ts` green in Chromium, WebKit and on an iPhone viewport; the core journey green ten times in a row.
- [x] **T26 Link previews.** Public forms show their own title and intro text in chats, the landing page has a preview image.
  Check: meta tags on the live site; unit tests for the intro text.
- [x] **T27 A reopened form shows the latest edits.** Found in the recheck: after editing a form, going back to the list and opening it again showed the version from before the edits, and the next autosave would have stored it. Fixed with `draft-memory.ts`.
  Check: `stability.spec.ts` reopens a form from the list and with Back; unit tests for the memory.
- [x] **T28 No layout shifts.** Embed code rendered on the server, text fields sized by CSS, placeholders with the size of the page, a header with fixed places, the block toolbar on a phone floats instead of opening a row, room for scrollbars is kept.
  Check: `stability.spec.ts` compares every creator page with and without scripts in Chromium, WebKit and on an iPhone; `scrollbar.spec.ts` runs with visible scrollbars in CI.
- [x] **T29 No layout shifts on a first visit.** With an empty cache, text wrapped again when the fonts arrived (up to 0.41 on the dashboard at 768 px). Stand-in fonts are scaled to ours weight by weight, widths no longer depend on the font (`ch`), the headline has fixed line breaks.
  Check: `first-visit.spec.ts` delays the fonts and keeps the shift under 0.02 at 1440, 768 and 390 px.

## Phase 7. First impression

- [x] **T30 Form design.** Theme in the form definition, "Design" panel in the editor (colour, background, cover), public form, preview, notices and embed use it.
  Check: US7 design points; unit tests for contrast and for returning to the default.
- [x] **T31 Templates.** Six templates, `/forms/new`, the empty dashboard shows them too.
  Check: unit test validates every template; a template form is published without edits in the e2e test.
- [x] **T32 Quick start.** Block type buttons in an empty form, an "All blocks" button next to the add line later on.
  Check: e2e adds a block with one click at desktop and phone width.
- [x] **T33 Demo, landing, delivery.** Example forms use designs, new screenshots, README, deploy, live check.
  Check: core journey, template and design pass on the live site at desktop and phone width; no layout shifts.
- [x] **T34 Third review.** A separate agent with a fresh context reviewed phase 7 and walked through the live product. Fixed: letters with tails were cut in the form title, "All blocks" left a slash in the line, deleting could not be undone, two quick clicks on different templates made two forms, faint text was below 4.5:1 on grey and tinted pages, a lost session looked like a lost connection, the design panel opened on the wrong colour, repeated answers in the demo data.
  Check: `undo.spec.ts`; the contrast test reads the colours from `globals.css`.
- [x] **T35 AI draft.** US8.
  Check: unit tests for `buildDraft`; `ai-draft.spec.ts` with a stand-in for the model, including the daily limit.
- [ ] **T36 AI draft live.** Switch it on in production and check real drafts in two languages, an unusable description and the time it takes.
  Check: a draft on the live site can be published without edits.

