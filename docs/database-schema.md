# Database Schema

> Status: **design for review**. It becomes `prisma/schema.prisma` in M2. PostgreSQL. Last updated: 2026-12-08.
> All tables have `id` (cuid/uuid), `createdAt`, `updatedAt` unless noted.

## Entity overview

```
Jurisdiction 1─* License 1─* Category 1─* LearningModule
                    │            │
                    │            └─* Question 1─* AnswerOption
                    │                   ├─* QuestionSource *─1 Source
                    │                   ├─* QuestionRevision
                    │                   ├─* ContentReview
                    │                   ├─* QuestionFeedback
                    │                   └─* Bookmark
                    ├─* ExamBlueprint 1─* ExamAttempt 1─* ExamAttemptItem
                    ├─* Product 1─* Purchase
                    └─* Entitlement
User 1─* PracticeAnswer, ExamAttempt, Bookmark, Entitlement, Purchase, ContentReview, AuditLog
Lead 1─* FreeQuizResult
```

## Enums

| Enum | Values |
|---|---|
| `Role` | STUDENT, EDITOR, REVIEWER, ADMIN |
| `ContentStatus` | DRAFT, NEEDS_REVIEW, VERIFIED, PUBLISHED, ARCHIVED |
| `Difficulty` | EASY, MEDIUM, HARD |
| `SourceType` | REGULATION, OFFICIAL_DOCUMENT, OFFICIAL_WEBPAGE, TEXTBOOK, MANUFACTURER_DOC, OTHER |
| `ReviewDecision` | APPROVED, CHANGES_REQUESTED |
| `AttemptStatus` | IN_PROGRESS, SUBMITTED, EXPIRED |
| `FeedbackType` | INCORRECT_ANSWER, UNCLEAR, TYPO, OTHER |
| `FeedbackStatus` | OPEN, RESOLVED, REJECTED |
| `EntitlementSource` | PURCHASE, BETA, ADMIN_GRANT, B2B_SEAT |
| `PurchaseStatus` | PENDING, PAID, REFUNDED, FAILED |

## Identity

**User**: `email` (unique, lowercased), `name`, `role` (default STUDENT), `emailVerifiedAt`, `deletedAt` (soft
delete then anonymise).
**Session / Account / Verification**: tables owned by the auth library (Better Auth); password hash lives in
`Account`.

## Catalog

**Jurisdiction**: `code` (unique, e.g. `NJ`), `name`.

**License**: `code` (unique, e.g. `NJ_BLACK_SEAL_LP`), `jurisdictionId`, `name`, `description`,
`isActive`. Seeded: NJ / `NJ_BLACK_SEAL_LP` only.

**Category**: `licenseId`, `slug`, `name`, `description`, `sortOrder`, `syllabusStatus` (PROPOSED | VALIDATED).
Unique (`licenseId`, `slug`).

**LearningModule**: `categoryId`, `slug`, `title`, `introduction`, `objectives` (text[]), `body` (markdown),
`status` (ContentStatus), `version`, `authorId`, `publishedAt`. Linked to sources through **ModuleSource**
(`moduleId`, `sourceId`, `locator`).

## Content

**Source**: `title`, `publisher`, `type` (SourceType), `url`, `citation` (e.g. "N.J.A.C. 12:90-x.x"),
`editionOrEffectiveDate`, `accessedAt`, `isOfficial`, `notes`. A source is a reference we consulted; we never store
copyrighted question text from it.

**Question**

| Field | Type | Notes |
|---|---|---|
| `licenseId` | FK | required; must match category's license |
| `categoryId` | FK | |
| `externalKey` | string, unique | stable key from the JSON file (e.g. `LP-SAF-0001`), used by the importer |
| `stem` | text | the question |
| `explanation` | text (markdown) | why the correct answer is correct |
| `difficulty` | Difficulty | |
| `status` | ContentStatus | |
| `version` | int | starts at 1; bumped on edit after first publish |
| `aiAssisted` | bool | true if AI helped draft it |
| `isFreeSample` | bool | may appear on the landing page / free quiz |
| `authorId` | FK User | |
| `verifiedById`, `verifiedAt` | | last approving review |
| `publishedAt`, `archivedAt` | timestamps | |

**AnswerOption**: `questionId`, `position` (0-based), `text`, `isCorrect`, `rationale` (why this option is right or
wrong). Constraints: 2–5 options; **exactly one** `isCorrect` per question (enforced in the content module and
checked by a deferred constraint trigger).

**QuestionSource**: (`questionId`, `sourceId`) primary key, `locator` (section / page / paragraph), `note`.

**QuestionRevision**: `questionId`, `version`, `snapshot` (JSONB: stem, options, explanation, sources),
`changedById`, `changeNote`. Written on every publish. Unique (`questionId`, `version`).

**ContentReview**: `questionId` (or `moduleId`), `reviewerId`, `version`, `decision` (ReviewDecision), `notes`.
Append-only.

### Status transitions (enforced in `content` module)

```
DRAFT ──submit──▶ NEEDS_REVIEW ──approve──▶ VERIFIED ──publish──▶ PUBLISHED
  ▲                    │                                  │
  └──request changes───┘                                  ├──unpublish──▶ VERIFIED
  ▲                                                       │
  └──────────────── edit (new version, back to DRAFT) ────┘
any state ──archive──▶ ARCHIVED
```

- approve requires: ≥ 1 QuestionSource, exactly one correct option, explanation present, reviewer ≠ author (unless
  four-eyes setting is off).
- Editing a PUBLISHED question keeps the published version live and works on a new draft version; the new version
  replaces it only when published.

## Practice and exams

**PracticeAnswer**: `userId`, `questionId`, `questionVersion`, `selectedOptionId`, `isCorrect`, `timeSpentMs`,
`answeredAt`. Index (`userId`, `questionId`, `answeredAt`).

**Bookmark**: (`userId`, `questionId`) primary key, `createdAt`.

**QuestionFeedback**: `userId`, `questionId`, `questionVersion`, `type`, `message`, `status`, `resolvedById`,
`resolutionNote`.

**ExamBlueprint**

| Field | Notes |
|---|---|
| `licenseId` | |
| `name` | e.g. "Practice exam (unofficial format)" |
| `questionCount` | int |
| `timeLimitMinutes` | int, nullable (null = untimed) |
| `passingPercent` | decimal |
| `categoryWeights` | JSONB `{categorySlug: share}`; null = uniform random |
| `isOfficialFormat` | bool, default **false**; can be true only if `specSourceId` points to a VERIFIED official source |
| `specSourceId` | FK Source, nullable |
| `isActive` | bool |

**ExamAttempt**: `userId`, `blueprintId`, `blueprintSnapshot` (JSONB, rules at start time), `status`, `startedAt`,
`deadlineAt` (nullable), `submittedAt`, `correctCount`, `totalCount`, `scorePercent`, `passed`.

**ExamAttemptItem**: `attemptId`, `position`, `questionId`, `questionVersion`, `optionOrder` (int[]),
`selectedOptionId`, `isCorrect` (set at scoring), `flagged`, `answeredAt`. Unique (`attemptId`, `position`).

## Access and payments

**Product**: `code` (unique), `licenseId`, `name`, `priceCents`, `currency`, `accessDays`, `isActive`.
Hypotheses for seed: `LP_QUESTION_BANK` $29, `LP_FULL_PREP_90D` $49 / 90 days.

**Purchase**: `userId`, `productId`, `provider`, `providerRef` (unique), `amountCents`, `currency`, `status`.

**Entitlement**: `userId`, `licenseId`, `productId` (nullable), `source` (EntitlementSource), `startsAt`,
`expiresAt` (nullable), `revokedAt`, `grantedById`. Active = started, not expired, not revoked.

Future B2B: `Organization` + `OrganizationSeat` tables feeding `Entitlement` with source B2B_SEAT. Not built now.

## Leads (landing page)

Built in M1 (migration `20261208145425_m1_leads_and_quiz_results`).

**Lead**: `email` (unique), `consent` (bool), `consentText` (the exact wording shown), `consentAt`, `planInterest`
(nullable: `question-bank` or `full-prep`), `source`, `utmSource`, `utmMedium`, `utmCampaign`, `licenseInterest`
(default `NJ_BLACK_SEAL_LP`), `referrer` (short label of the referring site when there were no UTM tags, e.g. `reddit`;
never a full URL; added in `20261209120000_analytics_events`), `unsubscribedAt`.

**FreeQuizResult**: `leadId` (nullable, set null if the lead is deleted), `questionKeys` (text[]), `answers` (JSONB),
`correctCount`, `totalCount`, `includedUnreviewed` (true when the quiz used draft questions in local dev),
`completedAt`. The planned `anonId` was dropped: the result id is kept in the browser session and sent with the
waitlist form instead.

**AnalyticsEvent** (migration `20261209120000_analytics_events`): anonymous visit statistics for `/admin`.
`event` (`page_view`, `quiz_started`, `quiz_completed`, `waitlist_submitted`, `pricing_clicked`; validated in
`src/lib/traffic.ts`, stored as text so new events need no migration), `path` (no query string), `source`
(`utm_source`, else a referrer label, else `direct`), `device` (`mobile`/`desktop` from the User-Agent), `metadata`
(JSONB, whitelisted per event: quiz score or plan), `createdAt`. Indexes on `(event, createdAt)` and `createdAt`.
No IP address, User-Agent, email or visitor id is stored.

## Audit

**AuditLog**: `actorId`, `action` (e.g. `question.publish`, `user.role_change`, `entitlement.grant`), `entityType`,
`entityId`, `metadata` (JSONB), `createdAt`. Append-only.

## Progress (derived, no tables in MVP)

Computed from `PracticeAnswer` and `ExamAttemptItem` joined to `Question.categoryId`:

- per category: attempted, correct, accuracy, last activity;
- weak category = accuracy lowest among categories with ≥ 5 answers;
- time spent = Σ `timeSpentMs` + Σ (`submittedAt` − `startedAt`).

Add a cached `CategoryProgress` table only if these queries become slow.
