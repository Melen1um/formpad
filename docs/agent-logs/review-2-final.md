# Review agent log: the final review

A separate agent with a fresh context, started by the main session. It read the code and returned findings;
it could not edit files. Shown: the brief it received, its messages, the tools it called and its final report.
Not shown: its internal reasoning and tool outputs. Private paths are redacted.

---

### Brief from the main agent

Read-only final review of Formpad, a Next.js 16 form builder at <repo>. Do NOT edit files, commit, or change data.

Context: read specs/constitution.md, specs/001-mvp/spec.md, specs/001-mvp/plan.md and CLAUDE.md first. P0 and P1 scope are both built now. An earlier review covered P0; its findings were addressed in commit 79d8234 ("fix: findings from the P0 review").

Review target: everything changed after commit 79d8234 (run `git log --oneline 79d8234..HEAD` and `git diff 79d8234..HEAD`), which includes the conditional-logic editor (src/features/editor/logic-editor.tsx, block-menu.tsx, block-view.tsx, src/lib/forms/edits.ts), the per-question summary (src/features/results/summary.tsx, results page), the embed snippet and auto-height messaging (src/features/share/share-panel.tsx, src/features/public-form/embed-resizer.tsx, next.config.ts headers), the landing page (src/app/page.tsx), and also verify that the fixes in 79d8234 are correct (src/lib/safe-next.ts, src/features/editor/save-queue.ts and workspace.tsx, src/server/forms.ts publishDraft, src/server/actions/forms.ts, src/features/editor/command.ts and composer.tsx, src/lib/forms/csv.ts).

Focus in this order:
1. Security: the postMessage embed protocol (origin checks, what the snippet trusts, injection via slug or title in the generated snippet), framing headers, anything that exposes another user's data, the open-redirect fix.
2. Correctness: logic editor states (source deleted or moved, option deleted, operator without value), summary math, publish transaction and autosave interplay, the slash-command rule.
3. Anything that would embarrass the product in front of a visitor who signs in with the demo account and clicks around for five minutes.

You may run `pnpm typecheck`, `pnpm lint`, `pnpm test` in that folder. A dev server is running on http://localhost:3200 with a seeded demo account (demo@formpad.app; the password is in the DEMO_PASSWORD line of .env, do not print it); you may read pages with curl, but do not submit forms or change data.

Output: findings most severe first, each with severity (high/medium/low), file:line, the problem, a concrete failure scenario, and a one or two sentence fix. Mark anything not verified as "unverified". Under 700 words. End with one line on what is solid.

<details><summary>Tool calls (4)</summary>

- `Bash`: `cd <repo> && git log --oneline -20 && git log --oneline 79d8234..HEAD && git diff --stat 79d8234..HEAD && ls specs specs/001-mv...`
- `Bash`: `cd <repo> && cat CLAUDE.md && cat specs/constitution.md && wc -l specs/001-mvp/*.md`
- `Bash`: `cd <repo> && cat specs/001-mvp/spec.md`
- `Bash`: `cd <repo> && cat specs/001-mvp/plan.md && cat specs/001-mvp/tasks.md | sed -n 1,80p`

</details>

**Agent:** Now the full diff.

<details><summary>Tool calls (49)</summary>

- `Bash`: `cd <repo> && git diff 79d8234..HEAD -- src e2e scripts | head -1200`
- `Read` ~/.claude/projects/<project-dir>/4ee9a516-0d8d-4136-af93-fff697dbe6c5/tool-results/bzmvmxmvr.txt
- `Bash`: `cd <repo> && cat next.config.ts && ls src/lib/forms src/server src/server/actions src/features/* && cat src/lib/forms/logic.ts`
- `Bash`: `cd <repo> && cat src/lib/forms/schema.ts`
- `Bash`: `cd <repo> && cat src/features/public-form/public-shell.tsx && cat src/app/layout.tsx && cat "src/app/f/[slug]/page.tsx" && grep...`
- `Bash`: `cd <repo> && git show 79d8234 --stat && cat src/lib/safe-next.ts; ls src/lib; grep -rn "safeNext\|safe-next" src --include=*.ts...`
- `Bash`: `cd <repo> && node -e '`
- `Bash`: `cd <repo> && cat "src/app/(auth)/login/page.tsx" src/server/actions/auth.ts && grep -n "next\|router\|location" src/features/au...`
- `Bash`: `cd <repo> && curl -s "http://localhost:3200/login?next=/.//evil.com" | grep -o 'next=[^"&]*' | head -3; curl -sI "http://localh...`
- `Bash`: `cd <repo> && cat src/features/editor/save-queue.ts && cat src/features/editor/workspace.tsx`
- `Bash`: `cd <repo> && cat src/server/forms.ts`
- `Bash`: `cd <repo> && cat src/server/actions/forms.ts src/server/actions/public.ts && cat src/lib/forms/validate.ts | head -80`
- `Bash`: `cd <repo> && cat src/lib/forms/results.ts && git log --oneline -- src/lib/forms/results.ts`
- `Bash`: `cd <repo> && sed -n 80,200p src/lib/forms/validate.ts && sed -n 1,50p "src/app/forms/[id]/results/page.tsx"`
- `Bash`: `cd <repo> && cat src/features/editor/command.ts && git diff ee72250 79d8234 -- src/features/editor/composer.tsx src/features/ed...`
- `Bash`: `cd <repo> && grep -rn "findCommand\|lastIndexOf(\"/\")" src && cat src/features/editor/command.test.ts | head -40 && sed -n 1,8...`
- `Bash`: `cd <repo> && grep -n "cloneBlock\|convertBlock" -A 30 src/lib/forms/blocks.ts | sed -n 1,90p`
- `Bash`: `cd <repo> && sed -n 30,50p src/features/editor/block-menu.tsx && grep -rn "contains\|not_equals" scripts/seed.ts | head`
- `Bash`: `cd <repo> && sed -n 1,140p src/features/public-form/form-renderer.tsx`
- `Bash`: `cd <repo> && grep -rn "reactStrictMode" node_modules/next/dist/server/config-shared.js | head -5; grep -rn "reactStrictMode" no...`
- `Bash`: `cd <repo> && grep -n "__NEXT_STRICT_MODE_APP" -B2 -A4 node_modules/next/dist/client/app-index.js | head -30; grep -rn "__NEXT_S...`
- `Bash`: `cd <repo> && grep -n "pending\|saving\|failed\|error" src/features/editor/form-header.tsx | head -20`
- `Bash`: `cd <repo> && sed -n 85,115p src/features/editor/form-header.tsx; cat src/features/editor/save-queue.test.ts | grep -n "dispose\...`
- `Bash`: `cd <repo> && git show 79d8234 -- src/features/editor/workspace.tsx | head -120`
- `Bash`: `cd <repo> && git show 79d8234 -- src/features/editor/save-queue.ts | head -90; git show ee72250:src/features/editor/save-queue....`
- `Bash`: `cd <repo> && grep -n "title:" scripts/seed.ts | head -20; cat src/proxy.ts 2>/dev/null | head -40; ls src`
- `Bash`: `cd <repo> && grep -n "Title\|title" scripts/seed.ts | head -30; ls src/app src/app/*`
- `Bash`: `cd <repo> && ls scripts; grep -rln "seed" scripts package.json; grep -n "\"db:seed\"" package.json`
- `Bash`: `cd <repo> && grep -n "definition\|logic\|slug\|closed\|isClosed\|^const\|^function\|^async" scripts/seed.ts | head -60`
- `Bash`: `cd <repo> && wc -l scripts/seed.ts && sed -n 20,80p scripts/seed.ts`
- `Bash`: `cd <repo> && grep -rln "seedDemo" src scripts e2e | head;`
- `Bash`: `cd <repo> && cat src/server/actions/demo.ts; grep -n "title\|logic\|isClosed\|slug" src/server/demo.ts | head -40; grep -rn "re...`
- `Bash`: `cd <repo> && sed -n 95,112p src/server/demo.ts; sed -n 160,210p src/server/demo.ts`
- `Bash`: `cd <repo> && (pnpm typecheck 2>&1 | tail -5; pnpm lint 2>&1 | tail -15; pnpm test 2>&1 | tail -12)`
- `Bash`: `cd <repo> && grep -rn "priority" node_modules/next/dist/shared/lib/get-img-props.js | grep -i "warn\|deprecat" | head -5; curl ...`
- `Bash`: `cd <repo> && ls node_modules/.pnpm | grep -i "^playwright" | head; ls ~/Library/Caches/ms-playwright 2>/dev/null | head; curl -...`
- `Bash`: `mkdir -p <scratch>/embed && cd <scratch>/embed && cat > host.html <<'EOF'`
- `Bash`: `curl -s http://127.0.0.1:8765/host.html | head -3; lsof -i :8765 | head -3`
- `Bash`: `cd <scratch> && lsof -i :18923 | head -2; (python3 -m http.server 18923 --bind 127.0.0.1 --directory embed >/dev/null 2>...`
- `Bash`: `cd <scratch> && node embed-test.cjs file://<scratch>/embed/host.html 2>&1 | head...`
- `Bash`: `cd <repo> && sed -n 1,60p src/features/share/share-panel.tsx`
- `Bash`: `cd <repo> && sed -n 108,125p src/server/demo.ts`
- `Bash`: `cd <repo> && cat src/app/preview/\[id\]/page.tsx | head -30; sed -n 1,60p src/features/editor/composer.tsx | grep -n "BlockPick...`
- `Bash`: `cd <repo> && sed -n 150,160p node_modules/next/dist/build/define-env.js; ps aux | grep -E "next (dev|start)|next-server" | grep...`
- `Bash`: `cd <repo> && ls node_modules/.pnpm | grep -E "^(jsdom|happy-dom|react-test-renderer|@testing-library)" | head`
- `Bash`: `cd <repo> && cat src/lib/forms/compare.ts | head -40`
- `Bash`: `cd <scratch> && cat > overflow.cjs <<'EOF'`
- `Read` <scratch>/landing-390.png
- `Bash`: `cd <repo> && grep -rn "isExternalURL" node_modules/next/dist/client/components/app-router-instance.js node_modules/next/dist/cl...`

</details>

## Report returned to the main agent

## Formpad final review, changes after 79d8234

**1. High: open redirect still works.** `src/lib/safe-next.ts:13-15`
- **Problem:** The URL is normalised after the `//` check. Dot segments then collapse into a protocol-relative path.
- **Verified:** node gives `safeNext("/.//evil.com") === "//evil.com"`. The same happens for `/a/..//evil.com` and `/%2e//evil.com`. curl on `/login?next=/.//evil.com` renders `next=%2F%2Fevil.com` into the page.
- **Scenario:** A signed-in user gets `redirect(next)` at `login/page.tsx:11`. A signed-out user signs in, then hits `router.replace(next)` at `auth-form.tsx:38`. Next treats that as an external URL and navigates to evil.com. The last hop was read in Next's source, not clicked through.
- **Fix:** Compute `out = pathname + search + hash` and return the fallback if `out.startsWith("//")`. Add the three cases above to `safe-next.test.ts`.

**2. Medium: autosave never fires in dev (StrictMode).** `workspace.tsx:85-91`, `save-queue.ts:70-79`
- **Problem:** 79d8234 made `dispose()` permanent (`disposed = true`, so `schedule()` does nothing). The App Router has StrictMode on by default (checked in `next/dist/build/define-env.js`). StrictMode runs the effect cleanup once on mount, so the queue is disposed before any edit.
- **Scenario:** In `pnpm dev` the editor shows "Saving..." forever. Edits only reach the server on tab-hide, publish or unmount, and a reload loses them. Production is unaffected and e2e runs on a production build, so tests cannot see this. Not reproduced in a browser (that needs a sign-in).
- **Fix:** Add `queue.resume()` in the effect setup, or keep `dispose()` timer-only.

**3. Medium: the embedded form grows but never shrinks.** `embed-resizer.tsx:13-18` with `layout.tsx:31`
- **Problem:** It sends `documentElement.scrollHeight` and observes `body`, but body is `min-h-dvh`. That height is never less than the current iframe height.
- **Verified with Playwright** (non-GET requests blocked, so no view was counted). Demo feedback form: the iframe went from 1067 to 1297 px when "No" revealed the follow-up. It stayed at 1297 after "Yes" hid it again, with content back at 1067. That leaves a 230 px blank gap, and the same applies after a step change or the thank-you screen.
- **Fix:** Measure and observe `<main>` (`getBoundingClientRect().height`) instead of the document.

**4. Medium: the snippet does not work in a local HTML file, although the T17 check claims it does.** `next.config.ts:24`
- **Verified (Chromium only):** from a `file://` page the frame is blocked. Chromium reports that `frame-ancestors *` "matches only URLs with network schemes". From an http host it works.
- **Scenario:** A visitor pastes the snippet into `test.html` and sees a blocked frame.
- **Fix:** Send no `frame-ancestors` header on `/f/*`, or correct the T17 check.

**5. Low to medium: conditions are not rechecked when the source question changes type.** `logic.ts:150-158`
- **Problem:** Only choice option ids are revalidated.
- **Scenario A:** Change the source from single choice to short text. The condition becomes "is `<random option id>`", the text box shows that id, and the follow-up never appears.
- **Scenario B:** A short-text source with "contains abc" changed to rating. The editor shows "is 1 star" because React picks the first option, while the stored "contains abc" never matches.
- **Fix:** Have `sanitizeLogic` drop or reset conditions whose operator is not allowed for the source type, or whose value does not parse.

**6. Low: an empty value silently hides a question forever.** `logic-editor.tsx:98-101`
- **Scenario:** Pick "is" or "contains" on a text, number or date source and leave the value empty. The condition can never be true, so the question never shows (required checks are skipped), and publish gives no warning.
- **Fix:** Treat an empty value as invalid in sanitize and publish, or show an inline "Type a value".

**7. Low: the summary counts choices by label.** `results.ts:121-130`, `summary.tsx:31`
- **Scenario:** Rename an option ("Not sure" to "Maybe") and republish. All earlier answers move to "Removed options" and "Maybe" shows 0, while the table still shows "Not sure". Two options with the same label merge into one bar.
- **Also:** Multi-choice percentages use all responses, single choice uses answered ones. That is inconsistent for conditional questions.
- **Fix:** Store the option id in the snapshot and count by id, falling back to the label. Use one denominator.

**8. Low: the snippet's message listener finds the frame by a slug from any Formpad window.** `share-panel.tsx:121`
- **Scenario:** Another Formpad frame on the same host page can resize or collapse an embed. A slug containing `"]` throws in the host page's console. With two embeds of the same form, only the first one resizes.
- **Fix:** Match the frame with `e.source === f.contentWindow` across `iframe[data-formpad]`, and require `typeof d.height === "number"`.

**Checked and fine:**
- The publish transaction is correct: it locks the row (`SELECT ... FOR UPDATE`), and the editor saves everything before publishing.
- Moving a block, deleting a question or deleting an option removes the broken condition and shows a toast.
- The slash rule is right ("Yes/No" stays text, Esc keeps the text).
- The CSV delimiter and formula guard are right.
- Title and slug injection into the snippet is handled.
- App pages send `frame-ancestors 'none'` and `X-Frame-Options: DENY` (checked with curl).

**What is solid:** owner scoping on results, summary and export; `pnpm typecheck`, `pnpm lint` and 65 unit tests pass; the landing page has no overflow and no console errors at 390 and 1440 px in Chromium and WebKit.

Test scripts are in `<scratch>/` (`embed-test.cjs`, `overflow.cjs`). No project files or data were changed.

