# Review agent log: design, templates and first impression

A separate agent with a fresh context, started after templates and form design were added (tasks T30 to T33).
It read the code, used the live demo account and returned findings; it could not edit files. Shown: the brief
it received and its final report. Not shown: its reasoning, tool calls and tool outputs. Private paths are redacted.

What was fixed is listed under T34 in [`specs/001-mvp/tasks.md`](../../specs/001-mvp/tasks.md).

---

### Brief from the main agent

You are an independent reviewer with fresh eyes. Do not change any file, do not commit, do not deploy.

Project: . (Next.js 16 form builder, a simplified Tally). Read CLAUDE.md, specs/constitution.md and specs/001-mvp/spec.md first (section "Phase 7" and US7 are new).

Two earlier review agents covered everything before phase 7. Nobody independent has reviewed the range `2a8104f..HEAD` yet, plus the small fixes T25-T29 before it. Your job, in this order:

1. Code review of `git diff c737ff4..HEAD -- src e2e scripts` against the spec and the constitution. Look for real defects: wrong behaviour, data loss with autosave/publish, security (owner scoping, input validation), accessibility, broken states (loading, pending, back button), hydration problems, things that break on a phone or with the keyboard. Read the surrounding code where needed. Verify each finding by reading or by a small check; do not report guesses as facts.

2. A walk through the live product as a picky visitor who has five minutes and knows Tally: https://formpad-app.vercel.app . Use a throwaway Playwright script (Playwright is installed in the project; put scripts in <scratch>/review and run them from the project folder with `pnpm exec tsx <path>`; imports resolve if you place the script temporarily as e2e/_review_*.mts, which you must delete afterwards). Sign in with the "Try the demo account" button on the home page; do NOT sign up for new accounts and do NOT type any password. You may create forms in the demo account, name them "Review ...", and must delete them afterwards; do not touch the four example forms and do not press "Restore example forms". Look at screenshots at 1440 px and 390 px wide.

macOS has no `timeout` command. Keep each script under a minute.

Report, in at most 500 words:
A. Defects, most severe first: file:line, what happens, how to reproduce, confirmed or only suspected.
B. The three things that most weaken the first impression for that visitor, concretely.
C. The three additions that would impress most relative to effort, and which obvious ideas are not worth it.
Say plainly if you found no serious defect.

### Final report

No serious defect: no data loss, owner-scoping gap or console error found in this range. Typecheck, lint and 96 unit tests pass. I did not run the e2e suite. "Confirmed" means reproduced on the live site unless noted.

**A. Defects, most severe first**
1. `src/features/editor/editor.tsx:153` with `auto-textarea.tsx`: the form title's descenders are cut flat, in Chromium and WebKit. Open "How was your order?" and look at the "y". It also shows in the landing hero (`public/shots/editor.png`, the "g"). The box is 92 px and the text needs 95. Commit 98a28c1 (T28) replaced the self-sizing textarea. Fix: bottom padding or a larger line height. Confirmed.
2. `composer.tsx:55-63`: closing "All blocks" leaves "/" in the line. Click it three times and the line holds "/ /"; picking Email then adds a question labelled "/". The menu also stays open when you click elsewhere. Confirmed.
3. Block menu, Delete: no confirmation, no undo, and Cmd/Ctrl+Z does nothing; autosave then stores the loss. Not in the spec, but it contradicts "like a document". Confirmed.
4. `create-button.tsx:39`: only the clicked button is disabled. Clicking a second template while the first is pending creates two forms. A double click on one template is safe. Confirmed.
5. `src/app/page.tsx:109`: "Each one is complete, with conditions" is false. Webinar, coaching and job application have none. Confirmed in code.
6. US7 promises 4.5:1 "in every combination". `text-faint` gives 4.04 to 4.26 on grey and tinted pages (composer placeholder and hint), and 4.26 for "5 questions" on the template page. `theme.test.ts` leaves that colour out. Confirmed by calculation.
7. `src/proxy.ts`: with the session cookie gone, autosave shows "Not saved, retrying" and never says you are signed out. Edits are saved once the session is back. Confirmed.
8. Minor, confirmed:
   - The Design panel opens with focus on Pine, not the chosen colour.
   - On Share, the link field is 44 px next to 48 px buttons.
   - An embed frame taller than a tinted form shows a grey strip below it, if the host strips the resize script.

**B. What most weakens the first impression**
1. The clipped title, in the hero image and in the first form a visitor opens.
2. Deleting a question by mistake cannot be undone. A Tally user will press Cmd+Z.
3. The demo data looks generated: the first two text answers in Results are the same sentence ("Sizes run small..."). Six phrases cover 13 answers.

Also noticeable: creating a blank form took 2.6 s and the first Results load 1.5 s, measured from my location, not the EU.

**C. Best additions for the effort (my judgement)**
1. **Undo/redo**: definitions are immutable, so a history stack in `workspace.tsx` plus an "Undo" toast is small.
2. **Hidden fields from the URL** (utm_source and similar): stored with each response, shown in Results and CSV. This is the most relevant one for marketing.
3. **Drop-off by step** in Results: a conversion insight visible in the demo without any setup. Needs a per-step counter.

A cheap extra: redirect to a URL after submitting (https only).

Not worth it now: AI form generation (API key, abuse on a shared demo, templates cover the need), uploads, teams, custom domains, more block types. Email and webhooks matter for a real launch, but a five-minute visitor will not see them.

**Clean-up:** I created five forms in the demo account: two named "Review ...", and three that kept their template names because they came from the double-click test. All are deleted, and the four examples remain. No repository files changed; my temporary e2e scripts are removed.
