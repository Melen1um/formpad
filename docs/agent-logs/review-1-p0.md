# Review agent log: the review after P0

A separate agent with a fresh context, started by the main session. It read the code and returned findings;
it could not edit files. Shown: the brief it received, its messages, the tools it called and its final report.
Not shown: its internal reasoning and tool outputs. Private paths are redacted.

---

### Brief from the main agent

You are reviewing a small Next.js 16 app, Formpad (a simplified Tally-style form builder), at <repo>. Do NOT edit any files; this is a read-only review. Report findings only.

Read first: specs/constitution.md, specs/001-mvp/spec.md (scope P0 and acceptance criteria US1-US5), specs/001-mvp/plan.md, CLAUDE.md, AGENTS.md (note: this Next.js version differs from older ones; docs are in node_modules/next/dist/docs/).

Scope of the review: everything under src/ (all P0 work is done: auth, dashboard, editor, autosave, publish, share, public form, submissions, results, CSV, settings). P1 items (conditional-logic editor UI, per-question summary, embed snippet) are NOT built yet; do not report their absence.

Check, in this priority order:
1. Security: every read/write of forms and submissions must be scoped to the owner (src/server/forms.ts, src/server/actions/*.ts, route handlers under src/app). Look for IDOR, missing requireUser, unvalidated input reaching the DB, open redirects (src/lib/safe-next.ts and its callers), CSV formula injection, anything that leaks other users' data, the public submit path trusting client data (hidden questions, invalid option ids, closed forms), and session/cookie handling with Better Auth (src/server/auth.ts, src/proxy.ts).
2. Correctness against the acceptance criteria in spec.md US1-US5: autosave ordering and data loss risks (src/features/editor/save-queue.ts, workspace.tsx), publish vs. draft separation, step navigation and validation in src/features/public-form/form-renderer.tsx, results with removed questions, view counting.
3. Robustness and UI states: unhandled errors, missing loading/empty/error states, accessibility basics (labels, focus, keyboard), React issues (stale closures, effects, hydration).

You may run read-only commands: `pnpm typecheck`, `pnpm lint`, `pnpm test` in that folder, and read any file. A dev server may already be running on port 3200; you may read pages with curl but do not submit forms or change data.

Output: a list of findings, most severe first. For each: severity (high / medium / low), file:line, what is wrong, a concrete failure scenario, and the fix you suggest in one or two sentences. Only report issues you verified by reading the code; mark anything uncertain as "unverified". Keep it under 900 words. If something is solid, you may say so in one line at the end.

<details><summary>Tool calls (35)</summary>

- `Bash`: `ls && find src -type f | sort && wc -l specs/constitution.md specs/001-mvp/spec.md specs/001-mvp/plan.md CLAUDE.md AGENTS.md`
- `Read` <repo>/specs/001-mvp/spec.md
- `Bash`: `cat specs/constitution.md AGENTS.md && cat specs/001-mvp/plan.md`
- `Bash`: `cat -n src/server/forms.ts src/server/session.ts src/server/auth.ts src/proxy.ts src/lib/safe-next.ts`
- `Bash`: `cat -n src/server/actions/*.ts && grep -rn "safeNext\|next=" src --include=*.ts --include=*.tsx`
- `Bash`: `grep -rn "safeNext\|next=\|searchParams" src`
- `Bash`: `cat -n src/features/auth/auth-form.tsx src/features/auth/demo-button.tsx "src/app/(auth)/login/page.tsx" "src/app/(auth)/layout.tsx" src/lib/auth-client.ts`
- `Bash`: `for f in "src/app/api/auth/[...all]/route.ts" "src/app/forms/[id]/results/export/route.ts" "src/app/forms/[id]/layout.tsx" "src/app/forms/[id]/page.tsx" "src/ap...`
- `Bash`: `cat -n src/lib/forms/schema.ts src/lib/forms/validate.ts src/lib/forms/logic.ts`
- `Bash`: `cat -n src/features/public-form/form-renderer.tsx`
- `Bash`: `cat -n src/features/editor/save-queue.ts src/features/editor/workspace.tsx`
- `Bash`: `cat -n src/features/editor/form-header.tsx src/components/app-header.tsx src/components/user-menu.tsx`
- `Bash`: `grep -n "maxLength\|LIMITS" -r src/features src/components | head -50; wc -l src/features/editor/*.tsx src/features/editor/*.ts`
- `Bash`: `cat -n src/features/editor/editor.tsx src/features/editor/composer.tsx src/features/editor/insert-block.ts src/features/editor/focus.tsx`
- `Bash`: `cat -n src/features/editor/block-view.tsx src/features/editor/options-editor.tsx`
- `Bash`: `cat -n src/lib/forms/edits.ts src/lib/forms/compare.ts src/lib/forms/results.ts src/lib/forms/csv.ts`
- `Bash`: `cat -n src/features/dashboard/form-list.tsx src/features/dashboard/new-form-button.tsx`
- `Bash`: `cat -n src/components/ui/dialog.tsx src/components/ui/button.tsx src/components/ui/field.tsx | head -230; find src/app -name "loading.tsx" -o -name "error.tsx" ...`
- `Bash`: `cat -n src/features/public-form/fields.tsx src/features/public-form/public-shell.tsx`
- `Bash`: `cat -n src/features/editor/block-menu.tsx src/features/editor/block-picker.tsx src/features/editor/insert-button.tsx src/features/editor/auto-textarea.tsx`
- `Bash`: `cat -n src/features/settings/settings-panel.tsx src/features/share/share-panel.tsx`
- `Bash`: `cat -n src/features/results/responses-table.tsx src/features/results/stats.tsx src/lib/forms/blocks.ts | head -330`
- `Bash`: `cat -n next.config.ts src/server/db/index.ts && sed -n 1,200p src/server/db/schema.ts && cat package.json && ls specs/001-mvp scripts`
- `Bash`: `grep -n "session\|delete\|DEMO" scripts/seed.ts | head -30; grep -n "^\s*- \[" specs/001-mvp/tasks.md | head -40`
- `Bash`: `(pnpm typecheck 2>&1 | tail -15); echo "---LINT"; (pnpm lint 2>&1 | tail -20); echo "---TEST"; (pnpm test 2>&1 | tail -15)`
- `Bash`: `node -e '`
- `Bash`: `cd <repo>/node_modules/next/dist/client/components && grep -rn "isExternalURL" --include=*.js . | head -10; grep -n "function n...`
- `Bash`: `cd <repo>/node_modules/next/dist/client/components && sed -n 90,170p sequential-router-queue.js; sed -n 20,60p app-router-utils...`
- `Bash`: `cd <repo>/node_modules/next/dist/client/components/router-reducer/reducers && sed -n 225,300p server-action-reducer.js`
- `Bash`: `cat -n src/components/status-badge.tsx; grep -rn "Unpublished\|unpublished" src --include=*.tsx | head`
- `Bash`: `cat -n src/lib/time.ts; cat -n src/components/ui/menu.tsx | sed -n 1,80p`
- `Bash`: `sed -n 118,200p src/lib/forms/blocks.ts`
- `Bash`: `grep -n "focus" src/app/globals.css | head; grep -rn "outline-none" src --include=*.tsx | wc -l`
- `Bash`: `cat -n src/lib/forms/forms.test.ts | grep -n "describe\|it(" | head -50; cat -n src/features/editor/save-queue.test.ts | sed -n 1,84p | grep -n "it(\|test("`
- `Bash`: `curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3200/f/zzzzzzzzzz; curl -sI http://localhost:3200/f/zzzzzzzzzz | grep -i "content-security\|x-frame"; ...`

</details>

## Report returned to the main agent

## Formpad review (read-only). `pnpm typecheck`, `pnpm lint` and `pnpm test` all pass (42 tests).

### High
None found.

### Medium

1. **Open redirect after sign-in.** `src/lib/safe-next.ts:3` blocks `//` and `/\`, but not tab, CR or LF. `/login?next=%2F%09%2Fevil.com` gets through: the dev server reflects it in the signup link. Browsers strip tab and newline when parsing a URL, so `new URL("/\t/evil.com", origin)` becomes `http://evil.com/` (checked in Node). After a password sign-in, `auth-form.tsx:38` calls `router.replace(next)`. Next's router treats that as an external URL and does a full navigation to evil.com. The same value also reaches `signInDemo` (`actions/auth.ts:18`) and `redirect(next)` in `login/page.tsx:11` and `signup/page.tsx:11`; those two server paths are unverified. **Fix:** parse with `new URL(value, "http://x")`, require that origin, return `pathname + search + hash`, and reject any control characters.

2. **Autosave drops the last edit on in-app navigation.** `workspace.tsx:67` calls `queue.dispose()` on unmount, which only clears the 600 ms timer (`save-queue.ts:62`). The "Forms" breadcrumb (`form-header.tsx:51`), the wordmark (`app-header.tsx:10`), browser Back and Sign out all unmount the `[id]` layout. `beforeunload` does not fire for these. **Scenario:** type, click "Forms" within 600 ms, and the change is never saved. **Fix:** call `queue.flush()` (not `dispose()`) on unmount, or flush before these links navigate.

3. **Autosave hides permanent failures.** `workspace.tsx:63` reduces every result to `result.ok`, so messages such as "This form no longer exists." or "Reload the page" are dropped. `save-queue.ts:86-93` then retries forever, showing only "Not saved, retrying". The retry timer also survives `dispose()`. If the session expires, `requireUser()` redirects inside the action (`session.ts:20`), the router goes to `/login`, and the unsaved edits are lost. **Fix:** return a "fatal" kind from the save callback, stop retrying, show the message, and stop all timers once disposed.

4. **Typing a slash in the composer breaks question entry.** `composer.tsx:21-25` opens the menu at any `/`, not only on an empty line as the spec says. **Scenario:** "Yes/No" + Enter inserts a *Text* paragraph "Yes", because "no" matches the keyword "note". "tea/coffee" + Enter does nothing. Esc deletes everything after the slash. **Fix:** open the menu only when `/` is the first character or follows whitespace, and let Enter with no match add a short answer.

5. **The public form can fail with no message.** `form-renderer.tsx:118-127`: when the server returns field errors for ids the client does not render, `showServerErrors` finds nothing and `formError` is never set. This happens with `_form` (malformed answers) or after the owner republishes with a new required question. **Scenario:** the button re-enables and the respondent sees nothing. **Fix:** always set `formError` to `result.error`, and keep field errors as extra detail.

### Low

6. **Publish and autosave can race.** `publishFormAction` writes `draft` from the client snapshot (`forms.ts:145`). An autosave started during a slow publish can be processed before it but answer after it. `markSaved` and `flush` then decide nothing is dirty, so the server keeps the older draft (unverified race). The `prepareForPublishing` option labels also make the server draft differ from the client copy. Plan section 4 says publish copies the stored draft, and `plan.md` was not updated. **Fix:** `flush()` first, then copy the stored draft to `published` on the server, without taking `draft` from the client.

7. **Phone width (390 px) shows no save state.** `SaveIndicator` is `hidden sm:inline-flex` and the status badge is `hidden md:inline-flex` (`form-header.tsx:61,87-91`). US2 expects to see "Saving" then "Saved", and there is no "Unpublished changes" label anywhere.

8. **Missing error handling.** `setClosed` (`workspace.tsx:109-121`) and `ConfirmDialog` (`dialog.tsx:66-74`) have no `catch`. A network error leaves the Settings switch disabled (`settings-panel.tsx:78-82`) or causes an unhandled rejection with no toast.

9. **Missing route states.** There is no `error.tsx`, `not-found.tsx` or `loading.tsx` anywhere. A DB error or a 404 shows Next's default page. This is planned in T18.

10. **Accessibility.**
    - A step change is not announced and focus does not move; `aria-label` sits on a plain div (`form-renderer.tsx:167`).
    - The rating `radiogroup` has no accessible name (`fields.tsx:239`).
    - Editor text fields use `outline-none` with no visible focus ring.

11. **Spec and code-rule drift.**
    - Sign-in has "Try the demo account", which signs in directly; US1 says "Use demo account" fills in the credentials. Update the spec or the button.
    - Non-null assertions break the CLAUDE.md rule: `editor.tsx:114-116`, `insert-block.ts:13`, `block-view.tsx:144`.

12. **Dashboard query.** `listForms` (`forms.ts:32-36`) groups the whole `submissions` table on every dashboard load. It does not leak data (the join is owner-scoped), but it gets slower as total submissions grow. Filter the subquery to the owner's forms.

13. **Unverified: mobile block menu.** Below 768 px the block toolbar shows only while the block has focus (`block-view.tsx:93`). Opening the Radix menu moves focus into a portal, so the trigger may disappear and the menu may jump or close. Check in WebKit at 390 px.

14. **Unverified: CSV in Excel.** The export is comma-separated with a BOM (`csv.ts:21`). Excel in a German or Russian locale uses `;` as the list separator and may put everything in one column when the file is double-clicked. Check in Excel against the "opens correctly in Excel" criterion.

### Solid
- **Owner scoping** is consistent: every function in `forms.ts`, every server action calls `requireUser` and checks the uuid, the CSV export uses the session plus `getForm`, and preview, layout and results are owner-only. I found no IDOR.
- **The public submit path trusts nothing from the browser.** It reloads the published version, rejects closed and unpublished forms and invalid option ids, drops hidden questions, ignores unknown keys, and handles the honeypot correctly.
- **The CSV formula-injection guard is correct**, and answers are trimmed before storage.
- **Results keep columns for removed questions**, and completion rate is capped at 100%.

