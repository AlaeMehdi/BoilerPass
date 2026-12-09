# API Plan

> Status: **plan for review**. Last updated: 2026-12-08.

## Conventions

- Base path `/api/v1`. JSON in and out. Pages may call domain modules directly through server actions; the HTTP API
  exposes the same module functions for testing, future clients and integrations.
- Auth: session cookie. `401` if not signed in, `403` if role or entitlement is missing.
- Validation: Zod; invalid input → `422` with `{ error: { code, message, fields } }`.
- Errors: `{ error: { code: "EXAM_EXPIRED", message: "..." } }`.
- Pagination: cursor-based, `?cursor=&limit=` (max 50) → `{ items, nextCursor }`.
- Rate-limited endpoints marked ⏱.
- **Answer-key rule:** no response contains `isCorrect` or rationale for an option before the user has answered
  (practice) or submitted (exam).

Access column: **P** public · **S** signed-in student with active entitlement · **E** editor+ · **R** reviewer+ ·
**A** admin.

## Public (validation phase, M1)

**As built (M1):** these are Next.js server actions in `src/app/actions.ts`, not REST routes. The landing page is
the only caller.

| Action | Access | Purpose |
|---|---|---|
| `startQuiz()` | P | 10 random free-sample questions with no answer key. Only VERIFIED/PUBLISHED questions, unless `SHOW_UNREVIEWED_QUESTIONS="true"` **and** `NODE_ENV` is not production (local review of drafts). Returns `unavailable` when fewer than 10 are eligible. |
| `submitQuiz(answers)` ⏱ 20/min/IP | P | Exactly 10 `{questionKey, optionKey}` pairs, each one an eligible question → score, correct answers, explanations, sources. Saves a `FreeQuizResult` (a save failure is logged and does not block the score) and returns its id. |
| `joinWaitlist(form)` ⏱ 10/min/IP | P | Email, consent (required), plan interest, UTM, optional quiz result id. Honeypot field `company`. Idempotent on email: a repeat signup keeps the first consent record. Links the quiz result if it has no lead yet. |

`startQuiz` and `submitQuiz` also take an optional `attribution` (`{ utmSource, referrer, path }`, remembered by
the browser for the visit). `startQuiz`, `submitQuiz` and `joinWaitlist` record `quiz_started`, `quiz_completed`
(correct, total, percent) and `waitlist_submitted` (plan as `$29`/`$49`/`none`, whether the quiz was taken) in
`AnalyticsEvent` after the response is sent (`after()`); a failure is logged and never affects the action.
`joinWaitlist` also accepts `referrer` and stores only a short label (`reddit`, `google`) on the lead.

| Route | Access | Purpose |
|---|---|---|
| `POST /api/track` ⏱ 60/min/IP | P | Anonymous `page_view` or `pricing_clicked` (`plan`, `action: notify \| preorder`) sent with `navigator.sendBeacon`. Body ≤ 4 KB, validated with Zod (unknown fields dropped), same-origin only, bots skipped. Answers 204 with no body; 400/403/413/429 on bad input. |

No signed quiz token: the server re-checks on submit that every answered question is eligible, so the client can't
score questions it wasn't allowed to see. Rate limits are in memory, so they hold per server instance only.

## Owner dashboard (interim, before M2 roles)

| Route | Access | Purpose |
|---|---|---|
| `GET /admin` | password | Dashboard (period `?range=7d\|30d\|all`, default 30 days). Shows a sign-in form without a valid session. |
| server action `adminLogin(form)` ⏱ 10/15 min/IP | P | Checks `ADMIN_PASSWORD` (≥ 12 characters, constant-time compare) and sets the `bp_admin` cookie (`HttpOnly`, `Secure` in production, `SameSite=Strict`, path `/admin`, 12 h, HMAC-signed expiry). |
| server action `adminLogout()` | password | Clears the cookie. |
| `GET /admin/export` | password | Every lead as CSV (UTF-8 with BOM; formula-like cells prefixed with `'`). 401 without a session. |

Replaced by role-based admin (Better Auth, `ADMIN` role) when accounts arrive in M2/M3.

## Auth (M2), handled by Better Auth at `/api/auth/*`

Sign up ⏱, sign in ⏱, sign out, request password reset ⏱, reset password, verify email.

## Student (M2–M6)

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/me` | signed in | Profile, role |
| PATCH | `/me` | signed in | Update name |
| DELETE | `/me` | signed in | Delete account (anonymise) |
| GET | `/me/access` | signed in | Entitlements with expiry dates |
| GET | `/licenses/{code}/categories` | S | Categories with counts |
| GET | `/categories/{id}/modules` | S | Published modules |
| GET | `/modules/{slug}` | S | Module content + sources + linked question ids |
| GET | `/questions` | S | Filters: `category`, `difficulty`, `bookmarked`, `lastIncorrect`, `unanswered`. No answer key. |
| GET | `/questions/{id}` | S | One question, options in display order, no answer key |
| POST | `/questions/{id}/answer` | S | `{ optionId, timeSpentMs }` → `{ isCorrect, correctOptionId, explanation, optionRationales, sources }` |
| PUT | `/questions/{id}/bookmark` | S | Add bookmark |
| DELETE | `/questions/{id}/bookmark` | S | Remove bookmark |
| POST | `/questions/{id}/feedback` ⏱ | S | Report a problem |
| GET | `/exam-blueprints?license=` | S | Active blueprints incl. `isOfficialFormat` |
| POST | `/exams` | S | `{ blueprintId }` → new attempt (or the existing in-progress one) |
| GET | `/exams` | S | Attempt history |
| GET | `/exams/{attemptId}` | S (owner) | Attempt state: items without answer key, selections, flags, `deadlineAt` |
| PUT | `/exams/{attemptId}/items/{position}` | S (owner) | `{ selectedOptionId?, flagged? }`; rejected after deadline |
| POST | `/exams/{attemptId}/submit` | S (owner) | Score and close |
| GET | `/exams/{attemptId}/review` | S (owner) | Only when SUBMITTED/EXPIRED: full review with answers and explanations |
| GET | `/progress/summary` | S | Totals, accuracy, time spent, recent exams |
| GET | `/progress/categories` | S | Per-category stats, weakest/strongest |
| GET | `/progress/recommendation` | S | One next activity with reason |

## Admin and content (M3, M6)

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET/POST | `/admin/sources` | E | List / create sources |
| PATCH | `/admin/sources/{id}` | E | Edit source |
| GET/POST | `/admin/questions` | E | List (filters: status, category, author, aiAssisted) / create draft |
| GET/PATCH | `/admin/questions/{id}` | E | Read / edit draft (options and sources included) |
| POST | `/admin/questions/{id}/submit` | E | DRAFT → NEEDS_REVIEW |
| POST | `/admin/questions/{id}/review` | R | `{ decision, notes }` → VERIFIED or back to DRAFT |
| POST | `/admin/questions/{id}/publish` | R | VERIFIED → PUBLISHED (writes revision) |
| POST | `/admin/questions/{id}/unpublish` | R | PUBLISHED → VERIFIED |
| POST | `/admin/questions/{id}/archive` | R | → ARCHIVED |
| GET | `/admin/questions/{id}/revisions` | E | Version history |
| POST | `/admin/import/questions` | A | Import/upsert from repository JSON (by `externalKey`); dry-run option |
| GET/POST/PATCH | `/admin/modules[/{id}]` | E | Learning modules (same workflow endpoints as questions) |
| GET/POST/PATCH | `/admin/categories[/{id}]` | A | Categories |
| GET/POST/PATCH | `/admin/exam-blueprints[/{id}]` | A | Blueprints; setting `isOfficialFormat` requires a VERIFIED official source |
| GET | `/admin/feedback` | E | Problem-report queue |
| PATCH | `/admin/feedback/{id}` | E | Resolve / reject |
| GET | `/admin/users` | A | Search users |
| PATCH | `/admin/users/{id}` | A | Change role |
| POST | `/admin/users/{id}/entitlements` | A | Grant access (beta, manual) |
| DELETE | `/admin/entitlements/{id}` | A | Revoke |
| GET | `/admin/stats` | A | Users, active users, answers, exams, content by status, open reports |
| GET | `/admin/leads.csv` | A | Export leads with consent |

## Payments (M8, conditional)

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/checkout` | signed in | `{ productCode }` → hosted checkout URL |
| POST | `/webhooks/stripe` | provider (signature verified) | Payment events → Purchase + Entitlement |
