# Agent session logs

Formpad was built in one Claude Code session (Claude Opus, desktop app), then rechecked and extended in a second one. Both were in Russian; this page summarises them in English.

| File | What it is |
| --- | --- |
| [`main-session.md`](main-session.md) | The main session from the first message: the human's messages, the agent's messages and the tools it called. |
| [`review-1-p0.md`](review-1-p0.md) | A separate review agent with a fresh context, after the core (P0) was done. Its brief and its report. |
| [`review-2-final.md`](review-2-final.md) | A second fresh review agent at the end, on everything changed after the first review. |
| [`session-2-rechecks.md`](session-2-rechecks.md) | The second session: rechecks, layout shifts, design and templates, undo, AI draft. Only the parts about Formpad. |
| [`review-3-design.md`](review-3-design.md) | A third fresh review agent, on design and templates. Its brief and its report. |

How they were made: exported from the session's JSONL files with a small script. Left out: the agent's internal reasoning, tool outputs (file contents, command output) and system context. Paths, account and team names and all secret values are replaced with `<...>`, `[redacted]` or `[secret]`. Private details and remarks are left out or replaced. The second session also contains unrelated work, so only its Formpad parts are here.

## How the work was directed

The human's messages, translated:

1. *Study the brief. What do you think? Can you do all of it properly?* The agent read the PDF, proposed scope and stack, and flagged that session logs have to be exported without private context.
2. *Do we need GitHub?* and *I think I hit some limit on GitHub.* The agent checked the account and its limits (none blocking) and pointed out another public repository in the profile.
3. *Let's first define everything spec-first (SDD): decide what and how, then start.* The agent wrote the constitution, spec, plan and task list in [`specs/`](../../specs) and the agent configuration in [`CLAUDE.md`](../../CLAUDE.md), and asked for approval and where to build.
4. *Continue here.* Building started in the same session.
5. *Yes, deploy it* (a public repository, Vercel and a Neon database). The agent created the repository and the Vercel project, then stopped: the database provider's terms had to be accepted by the human.
6. *Accepted, continue.* The human accepted Neon's terms in a terminal the agent opened. While the agent worked, the human asked what exactly was being installed and what Neon is; the agent explained both before going on.

## Timeline

1. **Spec.** Scope split into P0 (must have), P1 (only after the P0 review) and P2 (described as next steps, not built). 24 tasks in 6 phases, each with a check.
2. **P0 build** (T01 to T14, T18 to T21). Scaffold, database, auth with a demo account, the pure form domain module with unit tests, dashboard, document-style editor with the `/` menu, autosave and publishing, the public form, results, CSV, settings, demo data, end-to-end tests and CI. Every commit names its task.
3. **Review 1.** A fresh agent reviewed P0 against the spec. Findings: an open redirect after sign-in (`/\t/evil.com`), lost edits when leaving the editor, endless retries on permanent save errors, a publish race, a slash inside "Yes/No" opening the menu, silent submit failures, accessibility gaps. All fixed in one commit with tests (`79d8234`).
4. **P1 build** (T15 to T17). Conditional logic, a per-question summary, the embed snippet, the landing page with real screenshots.
5. **Review 2.** A second fresh agent reviewed everything after `79d8234`. Findings: a second redirect variant (`/.//evil.com`), autosave switched off by React StrictMode in development, embeds that never shrank, the snippet blocked on local HTML files, conditions left invalid after a question type change, summary counts lost on renamed options. All fixed with tests (`300a737`).
6. **Deploy** (T23). Public repository, Vercel in Frankfurt, Neon in Frankfurt, migrations during the build, demo data seeded. The end-to-end suite ran against the live site (7 of 7), throwaway test accounts were removed afterwards. Hardening found at the end: the shared demo account cannot change its password or profile.

7. **Recheck before release** (T25, T26), 22 December. The human asked to check everything again and finish it. The agent reran all checks, walked through the product on a desktop and a phone, and fixed what it found: the `/` menu opened mostly below the edge of the screen, "page break" was not found in the menu, the public link field collapsed on a phone, summary bars had slightly different scales, and link previews showed Formpad's text instead of the form's. One end-to-end test typed into the wrong field after a validation error; the form was right, the test now waits for the focus.

8. **Layout shifts and an old draft** (T27 to T29), 22 December. The human asked to remove layout shifts and to compare the work with the brief again. The first measurement showed zeros everywhere because the probe itself was broken; a self-test revealed that, and the repaired one found the shifts listed in T28. Measuring with an empty cache and slow fonts then showed the biggest ones (T29). While reading the navigation code the agent found the most serious bug of the project: a form reopened from the list showed the version from before the latest edits. Both are fixed and covered by tests.

9. **First impression** (T30 to T32), 23 December. The human said the product looked unfinished. The agent compared it with the brief again, found nothing missing, and named what made it look empty: a new form was an almost blank screen, there were no templates and every form looked the same. It proposed three additions, the human approved them. Built in that order after updating the spec: form design, templates, block buttons in an empty form.

10. **Review 3, undo and the AI draft** (T34, T35), 23 December. The human asked what else would make the product stronger. The agent started a third fresh review and proposed an AI draft, and the human approved it. The review found no serious defect, but a question deleted by mistake could not be brought back, letters with tails were cut in the form title, and two quick clicks made two forms. All were fixed with tests. The reviewer also advised against the AI draft at this stage; it was built because the human had already chosen it, with daily limits and a switch. It is tested with a stand-in for the model and is off on the live site until model billing is set up (T36).

## Final checks

- 104 unit tests, 46 end-to-end tests locally (Chromium, WebKit, iPhone), CI green.
- Live site, 23 December, after the last deployment: delete a question, undo, save and reload on a desktop and a phone.
- Live site, 23 December, before it: template, design, publish, answer, results and delete in the demo account on a desktop and a phone; no layout shift on a first visit at three widths.
- Live site, earlier: 7 end-to-end tests on 19 December. After the 22 December deployment: the demo and respondent tests, and the full journey (create, publish, answer, results, CSV, delete) in the demo account on a desktop and a phone.
- Lighthouse on the live site, mobile profile: performance 97 to 100, accessibility 100, best practices 100, layout shift 0.
- The design detector used in the session reports no findings on `src/`.
