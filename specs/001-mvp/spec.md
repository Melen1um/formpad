# Spec 001: Formpad MVP

Status: draft for review
Goal: a simplified Tally as a working MVP, published on the web.

## 1. Problem and product

People who need a quick form (feedback, registration, applications) want to make one in minutes, share a link and read the answers in one place. Heavy form builders bury this under settings panels.

**Formpad** is a form builder where making a form feels like writing a document: type a title, press `/`, pick a question type, keep typing. Publish, share the link, collect responses, export them.

It is inspired by Tally's interaction model. The name, look and code are our own.

## 2. Who uses it

| Person | Goal | Account |
|---|---|---|
| Creator | Build a form, share it, read responses | Yes |
| Respondent | Fill the form quickly on any device | No |
| Visitor | Sign in to the demo account, try every part in a few minutes | Demo or own |

## 3. Scope

Priorities: **P0** is the MVP and must be finished and polished. **P1** is built only after all P0 items pass review. **P2** is written down as "next steps" and not built.

### P0: the core loop
1. **Accounts**: sign up with name, email and password; sign in; sign out. A seeded demo account with example forms and responses.
2. **Dashboard**: list of my forms with status, response count and last edit; create, rename, duplicate, delete (with confirmation).
3. **Editor**: document-style canvas.
   - Form title as an editable heading.
   - Insert blocks with the `/` command menu (searchable, keyboard driven) or a `+` button.
   - Question blocks: short text, long text, email, number, single choice, multiple choice, dropdown, date, rating (1 to 5).
   - Content blocks: heading, paragraph, page break.
   - Per question: label, optional help text, placeholder (text-like types), required toggle, options (choice types: add, edit, remove, reorder).
   - Reorder blocks by drag and drop and by keyboard; duplicate; delete.
   - Autosave with a visible "Saving / Saved" state. No save button.
4. **Publish**: drafts and published versions are separate. Publish makes the current draft live; later edits show "Unpublished changes" until published again. A form can be closed to stop new responses and reopened.
5. **Share**: public link with copy button and "open" link. Link previews in chats show the form's own title and intro text.
6. **Public form**: renders the published version at `/f/{slug}`; page breaks become steps with a progress indicator; client and server validation with clear messages; thank-you screen; friendly screens for closed or missing forms; basic bot protection (honeypot).
7. **Results**: views, submissions and completion rate; a table of submissions (newest first) with a detail view; delete a submission; CSV export.
8. **Settings**: thank-you title and message; close or reopen the form.
9. **Landing page**: one screen that says what Formpad is, with "Sign up" and "Try the demo".

### P1: chosen extras (in this order)
1. **Conditional logic**: "show this question only if" a previous question equals, does not equal, contains, is answered or is not answered. Hidden questions are not validated and not stored.
2. **Per-question summary** on the results page: counts for choice and rating questions, answer count for the rest.
3. **Embed**: copyable `<iframe>` snippet; the public form has a chrome-less embed mode.

Why these three: conditional logic and multi-step pages are what separates a form builder from a static HTML form; the summary is what a creator looks at first; embedding is how forms are used on real sites.

### Phase 7: first impression (added after a second look at the finished product)
A new form opened as an almost empty screen and every form looked the same. Moved up from P2, in this order:
1. **Form design**: accent colour, page background and a cover picked from presets, shown live in the editor and on the public form. No uploads: they need file storage and moderation, and the demo account is shared.
2. **Templates**: six ready forms next to the blank one, on the "New form" page and on the empty dashboard.
3. **Quick start in an empty form**: every block type is a visible button, so nobody has to know about `/`.

4. **AI draft**: describe the form in a sentence and get a complete, editable first version. Limited per person and per day, hidden when it is not configured.
5. **Undo and redo** in the editor. Found missing by the third review: deleting a question by mistake could not be taken back.

### P2: next steps (not built)
Email notifications on new responses, webhooks and integrations (Google Sheets, Zapier), file upload, own logo and cover images, partial submissions and drop-off analytics, password reset and email verification, team workspaces, rate limiting and captcha, custom domains, answer piping and calculated fields.

### Out of scope
Payments, subscriptions, pricing plans (out of scope).

## 4. User stories and acceptance criteria

**US1. Sign up and sign in**
- Given I am on the landing page, when I sign up with a valid name, email and password (8+ chars), then I land on an empty dashboard that invites me to create my first form.
- Given an existing account, when I sign in with a wrong password, then I see one generic error and stay on the form.
- Given I am signed out, when I open any `/forms` URL, then I am redirected to sign in and returned there afterwards.
- On the sign-in and sign-up pages, "Try the demo account" signs in to the shared demo account in one click (changed from "fills in the credentials" during the P0 review: one click is what a visitor needs).

**US2. Create and edit a form**
- When I click "New form", I choose between a blank form and a template. A blank form opens with the title focused, a template opens as a complete form that I can publish at once.
- In a form without blocks I see every block type as a button; clicking one adds it and puts the caret in it.
- When I type `/` on an empty line, a menu of block types opens and is fully visible, also at the bottom of the screen; typing filters it; Enter inserts the highlighted block; Esc closes it.
- When I change anything, the status shows "Saving" and then "Saved" within about a second; reloading the page shows my changes.
- When I leave a form and open it again, from the list or with the Back button, I see my latest edits, also when the last autosave had not finished.
- When I drag a block (or use the move up/down actions), the order changes and is saved.
- A choice question always keeps at least one option; deleting the last option is not possible.

**US3. Publish and share**
- A form that was never published shows "Draft"; its public link shows "This form is not published".
- When I click Publish, the public link starts serving exactly what I see in the editor.
- When I edit a published form, the public version does not change until I click "Publish changes".
- When I close a form, the public link shows "This form is closed" and the server rejects submissions.

**US4. Respond**
- The public form works without an account, on a 375 px wide screen and with the keyboard only.
- Required questions block "Next"/"Submit" with a message next to the field; email, number, date and choice values are validated on the server as well.
- With page breaks, I see one step at a time, a progress indicator, and Back keeps my answers.
- After submitting I see the thank-you screen; reloading does not resubmit.

**US5. Results**
- The results page shows views, submissions, completion rate and a table with one column per question.
- Answers to questions that were later removed are still shown (in columns marked as removed).
- CSV export downloads a UTF-8 file that opens correctly in Google Sheets and Excel, with the same columns as the table. Two variants: comma separated, and "CSV for Excel" with semicolons for Excel in locales such as French or German, which open comma files as one column.
- Only the owner can see a form's results; another signed-in user gets a 404.

**US6. Conditional logic (P1)**
- When I set "show if Q1 equals Yes" on Q2, the public form shows Q2 only after Q1 is answered "Yes".
- If Q2 is required but hidden, the form can be submitted without it, and the stored response does not contain it.
- A condition can only reference questions placed above it; moving blocks that would break a condition removes it and tells me.

**US7. Form design and templates**
- When I open "Design" and pick a colour, a background or a cover, the form in the editor changes at once and the choice is saved like any other edit.
- The public form, its closed notice, its thank-you screen and the embed use the published design; a design change goes live with "Publish changes".
- Going back to the default look leaves no "Unpublished changes" behind.
- Text and buttons keep a contrast of at least 4.5:1 in every combination.
- Every template is valid: its conditions work and it can be published without edits.

**US8. AI draft**
- When I describe a form and press "Write a draft", I land in the editor with a complete form: title, questions with fitting types, options, steps and conditions that work. Nothing is published by itself.
- The draft is written in the language of my description.
- Text that does not describe a form, a used-up limit and a failed request each give a clear message; my description stays in the field.
- The model's answer is treated as untrusted input: it passes the same validation as any form, and conditions that do not fit are dropped.
- When AI drafts are switched off, nothing about them is shown.

**US9. Undo**
- Cmd/Ctrl+Z and the Undo button take back the last edit, also a deletion; Shift+Cmd/Ctrl+Z and Redo bring it back. Typing in one go is one step.
- After deleting a block, the message offers "Undo".

## 5. Success criteria
- A visitor with the demo account can create, publish and submit a form in under 3 minutes without reading instructions.
- The end-to-end test of the core journey passes against the deployed build.
- Nothing jumps: no page moves when scripts load, placeholders take the same space as the content that replaces them, and buttons keep their place while I edit.
- No console errors on any page; public form Lighthouse performance and accessibility of 90+ on mobile.
- No request can read or change another user's forms or submissions (checked by tests and review).

## 6. Assumptions and open questions
- One user owns a form; no sharing between users (P2: workspaces).
- No email provider in the MVP, so no password reset and no email verification. Stated in the README.
- The demo account is shared by every visitor; the seed script can reset it.
- Hosting in the EU.
