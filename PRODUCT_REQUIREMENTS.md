# Product Requirements

> Scope: NJ Black Seal LP only. Last updated: 2026-12-08.
> Priority key: **V** = validation phase (Month 1 landing page) · **MVP** = Month 2 build · **LATER** = only after
> evidence · **NO** = explicitly deferred (see end).

Requirement IDs are stable so tests, issues and commits can reference them.

---

## 1. Validation landing page (V)

| ID | Requirement | Acceptance criteria |
|---|---|---|
| LP-1 | Product explanation and target license | Page names "NJ Black Seal Low Pressure" and states that the product is independent and unofficial. |
| LP-2 | Benefits and sample questions | At least 3 sample questions shown with explanations and sources. Only VERIFIED questions. |
| LP-3 | 10-question free quiz | Visitor answers 10 questions without an account and sees a score plus per-question explanations at the end. |
| LP-4 | Email collection | Email plus explicit consent checkbox, stored with consent text, timestamp and UTM source. Duplicate emails don't error. |
| LP-5 | Pricing hypotheses | $29 question bank and $49 full prep with 90-day access shown as **planned** offers. |
| LP-6 | Honest status | If the product is still in development, the page says so, with expected delivery date and refund terms for any pre-sale. |
| LP-7 | Disclaimer | Says the product does not replace NJDOL eligibility, experience or application requirements, and that questions are original practice questions, not official exam questions. |
| LP-8 | Conversion measurement | Track visits, quiz starts, quiz completions, email sign-ups, and pre-sale clicks, using privacy-friendly analytics. |
| LP-9 | Mobile | Usable on a 375 px wide screen. |

Pre-sales (taking money before the product exists) are a **business decision still open**. If chosen, it needs
written refund terms and a delivery date before it ships.

## 2. Accounts and authentication (MVP)

| ID | Requirement | Acceptance criteria |
|---|---|---|
| AU-1 | Register with email and password | Password policy enforced; duplicate email rejected with a neutral message. |
| AU-2 | Log in / log out | Session cookie (httpOnly, secure, sameSite); login rate-limited. |
| AU-3 | Password reset | Time-limited, single-use reset link by email; response doesn't reveal whether the email exists. |
| AU-4 | Profile | User can change name, email (re-verified) and password. |
| AU-5 | Access status | User sees what they have access to and the expiry date. |
| AU-6 | Roles | STUDENT, EDITOR, REVIEWER, ADMIN (see TECHNICAL_ARCHITECTURE.md §6). |

## 3. Student dashboard (MVP)

| ID | Requirement |
|---|---|
| DB-1 | Overall progress: share of published questions attempted, per category and overall. |
| DB-2 | Totals: answered, correct, incorrect, average score. |
| DB-3 | Strongest and weakest categories (minimum sample size before ranking, e.g. 5 answers). |
| DB-4 | Recent mock exam results. |
| DB-5 | One recommended next activity, from simple rules (see PR-4). |
| DB-6 | Simple, readable layout. No charts that need explanation. |

## 4. Learning modules (MVP)

| ID | Requirement |
|---|---|
| LM-1 | Content organised by category, then module. The category list is a proposal until the syllabus is validated (see [content/categories/categories.json](content/categories/categories.json)). |
| LM-2 | Each module has an introduction, learning objectives, explanation body, linked practice questions, and references. |
| LM-3 | Modules follow the same draft → review → publish workflow as questions. |

## 5. Practice question bank (MVP, most important)

| ID | Requirement | Acceptance criteria |
|---|---|---|
| QB-1 | Browse by category | Only PUBLISHED questions for licenses the user is entitled to. |
| QB-2 | Answer multiple-choice questions | 2–5 options (normally 4), exactly one correct; option order can be shuffled. |
| QB-3 | Immediate feedback | After answering, show the correct answer, an explanation, why each wrong option is wrong (where written), and the source reference. |
| QB-4 | Review incorrect answers | A filter for questions the user most recently got wrong. |
| QB-5 | Bookmarks | Toggle a bookmark; filter by bookmarked. |
| QB-6 | Filter by difficulty | easy / medium / hard. |
| QB-7 | No timer in practice mode | — |
| QB-8 | Report a problem | User can flag a question as wrong or unclear; it goes to an admin queue. |
| QB-9 | Answer key protection | The correct answer is never sent to the browser before the user answers. |

Question fields: see [docs/database-schema.md](docs/database-schema.md) and
[content/question-bank/question.schema.json](content/question-bank/question.schema.json).

## 6. Mock exams (MVP)

| ID | Requirement | Acceptance criteria |
|---|---|---|
| EX-1 | Start a mock exam from an exam blueprint | Questions drawn at random from PUBLISHED questions, following blueprint category weights if set. |
| EX-2 | Navigate and flag | Move between questions, flag for review, see answered/flagged/unanswered overview. |
| EX-3 | Timer | Remaining time shown; the deadline is enforced on the server; auto-submit at expiry. |
| EX-4 | Resume | Refreshing or reconnecting resumes the same attempt with the same deadline. |
| EX-5 | Submit and score | Server-side scoring; result shows score, pass/fail against the blueprint threshold, and per-category breakdown. |
| EX-6 | Review | After submission only: every question with the user's answer, correct answer, explanation, source. |
| EX-7 | Honest labelling | Unless the blueprint is marked `isOfficialFormat` with a VERIFIED source, the UI says "Practice exam: format not confirmed as official". |

**Not verified (do not hardcode):** official question count, time limit, passing score. The brief reports a
regulation citing a 65% minimum passing grade and a training provider describing 50 questions / 66%. Both are
recorded as unverified in [research/licensing-requirements.md](research/licensing-requirements.md).

## 7. Progress tracking (MVP)

| ID | Requirement |
|---|---|
| PR-1 | Track attempted / correct / incorrect per question and category, across practice and mock exams. |
| PR-2 | Exam history with scores over time. |
| PR-3 | Time spent practising (sum of answer time plus exam durations). |
| PR-4 | Next-step recommendation from simple rules: weakest category with enough data → practice it; few answers overall → study unanswered categories; strong everywhere → take a mock exam. No ML. |

## 8. Admin and content management (MVP)

| ID | Requirement |
|---|---|
| AD-1 | Create and edit categories, modules, sources, questions and answer options. |
| AD-2 | Attach one or more sources to a question, with a section or page locator. |
| AD-3 | Workflow: DRAFT → NEEDS_REVIEW → VERIFIED → PUBLISHED → ARCHIVED, with a review record for each decision. |
| AD-4 | A question cannot become VERIFIED without at least one source and a reviewer decision. |
| AD-5 | Editing a published question creates a new version; past attempts keep pointing to the version they saw. |
| AD-6 | Flag AI-assisted drafts; they need the same verification as any other draft. |
| AD-7 | Manage exam blueprints (question count, time limit, passing %, category weights, official flag + source). |
| AD-8 | User management: list, change role, grant/revoke access. |
| AD-9 | Statistics: users, active users, answers, exams, content by status, open problem reports. |
| AD-10 | Problem-report queue. |
| AD-11 | Import questions from the repository's `content/question-bank` JSON files. |

## 9. Access and payments (LATER: after validation)

| ID | Requirement |
|---|---|
| PA-1 | Products: $29 question bank, $49 full prep with 90-day access (price hypotheses to test). |
| PA-2 | Paid content is gated by an entitlement with an expiry date, checked on the server. |
| PA-3 | Hosted checkout (Stripe Checkout, or similar); no card data touches our servers. |
| PA-4 | Admin can grant access manually (beta users, refunds, B2B pilots). |

## 10. Non-functional requirements

| ID | Requirement |
|---|---|
| NF-1 | Mobile-first responsive UI; works on a 375 px screen. |
| NF-2 | Accessibility: WCAG 2.2 AA target (keyboard navigation, contrast, labelled inputs). |
| NF-3 | Security: validated input, server-side authorisation on every action, rate limits on auth and public forms. |
| NF-4 | Privacy: collect minimal personal data; privacy notice; ability to delete an account. |
| NF-5 | Low running cost: free or low-tier hosting until revenue. |
| NF-6 | Content traceability: every published question links to source(s), version, author and reviewer. |

## 11. Explicitly deferred (NO for the MVP)

AI tutor or chatbot · runtime AI-generated explanations · video library · complex illustrated lessons ·
gamification · social features / forums · native mobile apps · multiple states · advanced subscriptions · complex
recommendation algorithms.

Later hypotheses, not requirements: Spanish explanations, audio, eligibility/application checklist, logbook
guidance, more license categories, institution and employer accounts.

## 12. Open questions

1. Final product name and domain.
2. Pre-sales: yes or no? If yes, refund terms and delivery date.
3. Who reviews technical content? Ideally a licensed operator or instructor; this decides whether EDITOR and
   REVIEWER can be the same person.
4. Official exam format: count, time, passing score, delivery method (see research).
5. Email provider and analytics provider.
