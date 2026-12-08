# Roadmap

> Last updated: 2026-12-08. Business plan from the project brief, plus the engineering milestones mapped onto it.

## Principle

Build only what the current phase needs to answer its question. **The Month 1 go/no-go decision gates all MVP
work.**

---

## Month 1: market validation and foundation

**Question to answer:** do candidates want this, and will they pay?

| Week | Business work | Engineering work |
|---|---|---|
| 1 | Verify NJDOL facts (eligibility, application, logbook, exam format, passing score); collect official references; analyse competitors. | **M0 Project setup.** |
| 2 | ~10 customer-discovery interviews (non-leading questions). | Write and verify the first questions for the free quiz (content work, see `content/`). |
| 3 | Landing page copy, offer, refund terms. | **M1 Validation landing page.** |
| 4 | Drive targeted traffic; contact 5 schools or training providers; file an OPRA request for exam volume. | Monitor, fix, report conversion data. |

**Deliverables:** official reference collection, licensing facts register, competitor comparison, interview notes,
validation report, go/no-go decision.

**Proposed go thresholds** (hypotheses, not industry standards), within about six weeks:

- ≥ 30 pre-sales **or** ≥ 3% landing-page conversion after 1,000 targeted visits;
- OPRA data showing ≥ 1,500 NJ exam sittings per year;
- ≥ 1 school or employer letter of intent.

If not met: find out why before investing more.

---

## Month 2: MVP build (only on "go")

| Week | Brief's plan | Engineering milestone |
|---|---|---|
| 5 | Architecture, database, auth, roles, core models | **M2 Data model, auth and roles** |
| 6 | Student interface | **M3 Content admin and verification workflow** (moved earlier, see note) |
| 7 | Exam engine | **M4 Student practice** then **M5 Exam engine** |
| 8 | Progress and admin | **M6 Progress, dashboard, recommendations** |

**Note on ordering:** the brief puts admin question management in Week 8. We move content admin earlier (M3)
because students can't practise until 100–150 questions have been entered, sourced and reviewed. The review
workflow is on the critical path. Until M3 lands, questions are authored as JSON files in `content/question-bank/`
and reviewed through pull requests; M3 includes an importer.

**MVP done when** a user can: create an account → access material → study a topic → answer practice questions →
read explanations → complete a mock exam → review the result → track progress, and an admin can manage and verify
questions.

---

## Month 3: beta and first customers

| Week | Work | Engineering |
|---|---|---|
| 9 | Private beta (≥ 10 users), observe, collect feedback | **M7 Beta hardening**: manual access grants, problem reports, error monitoring, backups |
| 10 | Improve questions, explanations, navigation, mobile, exams | Fixes from beta |
| 11 | Acquisition tests: SEO articles, intent landing pages, YouTube explainers, school outreach, employers | **M8 Payments and entitlements** (only if pricing is validated) |
| 12 | Business evaluation | Metrics report |

**Week 12 decision:** continue LP, expand to HP, develop B2B, improve the offer, change market, or stop.

---

## Engineering milestones in detail

Every milestone ends with: tests passing, a development-log entry, docs updated, and a **review stop** before the
next milestone.

### M0: project setup ✅ (2026-12-08, awaiting review)
- `git init`, `.gitignore`, `.editorconfig`, README.
- Next.js + TypeScript (strict) app; ESLint, Prettier.
- Docker Compose for local PostgreSQL; Prisma initialised.
- Vitest (unit + integration) and Playwright (e2e) wired up with one passing test each.
- CI workflow: lint, typecheck, unit/integration tests, build.
- **Done when:** `npm run dev`, `npm test`, `npm run test:e2e` all work on a fresh clone with only Node + Docker.

### M1: validation landing page 🟢 (code frozen 2026-12-08, live at https://boilerpass.vercel.app)
Status: page, quiz, waitlist, privacy notice, Vercel Analytics events and Gumroad switch are built, tested and
deployed. Development is paused until the first user feedback; no M2 work until then. Still open (business, not
code): human review of the 10 draft questions (until then the production quiz shows "not open yet"), Gumroad
products, delivery date and refund terms (four environment variables, see README). See the development log.

- Landing page (LP-1 to LP-9): explanation, benefits, sample questions, pricing hypotheses, honest status,
  disclaimers.
- 10-question free quiz loaded from `content/question-bank/*.json` (**only status VERIFIED or PUBLISHED**), scored
  on the server; no answer key in the page bundle.
- Email capture → `Lead` table with consent; rate-limited.
- Privacy notice; privacy-friendly analytics events.
- **Blocked on:** at least 10 verified questions and final landing-page copy (business).
- **Done when:** deployed to a low-cost host and conversion events are visible.

### M2: data model, auth, roles
- Full Prisma schema from [docs/database-schema.md](docs/database-schema.md) and migrations; seed with NJ / Black
  Seal LP / proposed categories.
- Register, login, logout, password reset, profile (AU-1 to AU-6).
- Role-based authorisation helpers and tests.

### M3: content admin and verification workflow
- Admin CRUD for categories, modules, sources, questions, options (AD-1, AD-2).
- Status workflow with review records, versioning, AI-assisted flag (AD-3 to AD-6).
- JSON importer from `content/question-bank` (AD-11).

### M4: student practice
- Categories, modules, question bank, answer flow, explanations, bookmarks, incorrect-answer review, difficulty
  filter, problem reports (LM, QB).

### M5: exam engine
- Exam blueprints (AD-7); start, navigate, flag, timer, resume, submit, score, review (EX-1 to EX-7).

### M6: progress and dashboard
- Aggregates, weak/strong categories, history, time spent, rule-based recommendation (DB, PR); admin stats (AD-9).

### M7: beta hardening
- Manual access grants, entitlement checks, account deletion, error monitoring, database backups, accessibility pass.

### M8: payments (conditional)
- Products, hosted checkout, webhook-driven entitlements with expiry (PA-1 to PA-4).
