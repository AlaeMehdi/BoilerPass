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

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/free-quiz` | P | 10 free-sample questions (VERIFIED/PUBLISHED only), no answer key; returns a signed quiz token |
| POST | `/free-quiz/submit` ⏱ | P | Answers + token → score, correct answers, explanations, sources |
| POST | `/leads` ⏱ | P | Email, consent, UTM, optional quiz result id. Idempotent on email. |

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
