# Technical Architecture

> Status: **proposal for review**, nothing installed yet. Last updated: 2026-12-08.

## 1. Environment found (2026-12-08)

| Item | Found |
|---|---|
| OS | Windows 11 |
| Project folder | `C:\Users\Alae\BoilerPass`, empty, not a git repository |
| Node.js / npm | v26.13.0 / 11.20.0 |
| Docker | 29.9.3 (can run PostgreSQL locally) |
| Python | 3.12.10 (not needed for the app; usable for one-off content scripts) |
| git | 2.56.1 |
| Not installed | PostgreSQL client, pnpm/yarn/bun |

Conclusion: a Node/TypeScript stack needs nothing new on the machine apart from npm packages. PostgreSQL runs in
Docker.

## 2. Recommended stack

| Concern | Choice | Why |
|---|---|---|
| App framework | **Next.js (App Router) + TypeScript (strict)** | One codebase for the landing page, student app, admin and API. Server rendering is good for SEO pages (Month 3 acquisition). Cheap to host. |
| Database | **PostgreSQL** | Relational data (questions ↔ options ↔ sources ↔ attempts), strong constraints, JSONB where useful. Managed free/low tiers exist. |
| ORM / migrations | **Prisma** | Typed queries, readable schema, versioned migrations. |
| Auth | **Better Auth** (email + password, database sessions) | Handles password hashing, sessions, password reset and rate limiting; data stays in our Postgres; no per-user fees. |
| Validation | **Zod** | One schema for forms, API input and content JSON files. |
| UI | **Tailwind CSS** plus a small set of in-house components | Fast, consistent, mobile-first, no heavy UI kit. |
| Email | Transactional provider (Resend or Postmark); console logger in development | Password reset, lead confirmation. **Decision open.** |
| Analytics | Vercel Web Analytics (`@vercel/analytics`) | Cookieless, no banner needed, built into the host. Custom events need Vercel Pro. Decided 2026-12-08. |
| Payments | Stripe Checkout + webhooks | **Deferred** to M8, only after validation. |
| Testing | **Vitest** (unit and integration against a test database), **Playwright** (end-to-end) | See §8. |
| Hosting | Vercel (or similar) + managed Postgres (Neon or Supabase), free/low tier | Low cost until revenue. **Decision at M1 deploy.** |

Versions installed at M0 (2026-12-08): Next.js 16.5.1, React 19.3.1, TypeScript 5.9, Prisma 7.10.1 (Prisma 8 is
still a release candidate), Zod 4.6, Tailwind CSS 4.3, Vitest 5.1, Playwright 1.65, ESLint 10, PostgreSQL 17.

**Windows compiler note:** on this machine Windows Application Control blocks Next's native compiler. The npm
scripts run Next through `scripts/next.mjs`, which falls back to the official WebAssembly compiler with webpack only
when the native binary is blocked. See the M0 entry in [docs/development-log.md](docs/development-log.md).

**Credible alternative:** Django + PostgreSQL. Its built-in admin would cover much of the content-management
requirement for free. We prefer Next.js because the student-facing experience (exam timer, navigation, mobile
UX) and SEO pages are the product, and one TypeScript codebase is simpler for a small team. Revisit only if admin
tooling turns out to dominate the work.

## 3. System architecture

A **modular monolith**: one deployable app, one database, with clear module boundaries inside. No microservices.

```
          Browser (mobile / desktop)
                    │ HTTPS
┌───────────────────▼────────────────────────────────────────┐
│ Next.js app                                                │
│  ┌──────────────┐ ┌──────────────┐ ┌─────────────────────┐ │
│  │ Marketing    │ │ Student app  │ │ Admin app           │ │
│  │ landing,quiz │ │ practice,    │ │ content, review,    │ │
│  │ SEO pages    │ │ exams, dash  │ │ users, stats        │ │
│  └──────┬───────┘ └──────┬───────┘ └─────────┬───────────┘ │
│         │   Route handlers (/api/v1) + server actions      │
│         │   (thin: auth check → Zod validation → module)   │
│  ┌──────▼──────────────────▼─────────────────▼───────────┐ │
│  │ Domain modules (src/server/modules)                   │ │
│  │ auth · users · catalog · content · practice · exams · │ │
│  │ progress · access · leads · audit                     │ │
│  └──────────────────────────┬────────────────────────────┘ │
│                             │ Prisma                       │
└─────────────────────────────┼──────────────────────────────┘
                              ▼
                        PostgreSQL
          External (later): email provider, Stripe, analytics
```

### Module responsibilities

| Module | Owns |
|---|---|
| `auth` | Sessions, sign-up/in/out, password reset (wraps Better Auth) |
| `users` | Profile, roles, account deletion |
| `catalog` | Jurisdictions, licenses, categories, learning modules |
| `content` | Questions, options, sources, review workflow, versions, import |
| `practice` | Untimed answering, bookmarks, problem reports |
| `exams` | Exam blueprints, attempts, timing, scoring, review |
| `progress` | Read-side aggregates, weak/strong categories, recommendation rules |
| `access` | Products, purchases, entitlements (expiry checks) |
| `leads` | Landing-page email capture, free-quiz results |
| `audit` | Append-only log of content-status and role changes |

Rules: UI code never imports Prisma directly; modules expose functions; a module touches another module's tables
only through that module's functions. Learning content (`catalog`, `content`) stays separate from exam logic
(`exams`).

## 4. Key design decisions

1. **Exam rules are data.** An `ExamBlueprint` row per license holds question count, time limit, passing %,
   category weights and an `isOfficialFormat` flag, which can only be true when it links to a VERIFIED source.
   Nothing about the official exam is hardcoded.
2. **Multi-license from day one, single license in practice.** Everything hangs off `License` (which belongs to a
   `Jurisdiction`). Adding Black Seal HP later means data, not code.
3. **Content is versioned.** Editing a published question bumps its version and stores a snapshot; attempts record
   the version they showed. Past results stay explainable.
4. **Verification is enforced in code.** Publishing requires status VERIFIED, ≥ 1 source, and a review record.
   Students only ever see PUBLISHED content.
5. **Answer keys stay on the server.** Practice: the correct answer is returned only in the response to an answer.
   Exams: only after submission. Scoring is server-side.
6. **Timers are server-authoritative.** An attempt stores `deadlineAt`; late answers are rejected; overdue attempts
   are scored as submitted on next access.
7. **Progress is computed on read** from answer tables in the MVP (small data). Add cached aggregates only if it
   gets slow.
8. **Content starts in git.** Before the admin UI exists, questions are JSON files in `content/question-bank/`,
   validated against a JSON Schema in CI and reviewed via pull requests. The importer (M3) loads them into the
   database.

## 5. Folder structure (target, created incrementally)

```
BoilerPass/
├── PROJECT_CONTEXT.md, PRODUCT_REQUIREMENTS.md, ROADMAP.md, TECHNICAL_ARCHITECTURE.md, CLAUDE.md
├── research/                    market, competitors, official references, licensing facts
├── content/
│   ├── question-bank/           *.json questions + question.schema.json
│   ├── categories/              categories.json
│   └── content-verification.md
├── docs/                        database-schema, api-documentation, development-log
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── src/
│   ├── app/                     Next.js routes
│   │   ├── (marketing)/         landing page, free quiz, legal pages
│   │   ├── (auth)/              login, register, reset password
│   │   ├── (student)/           dashboard, study, practice, exams, account
│   │   ├── admin/               content, review queue, blueprints, users, stats
│   │   └── api/
│   │       ├── auth/[...all]/   Better Auth handler
│   │       └── v1/              REST route handlers (thin)
│   ├── server/
│   │   ├── modules/             auth, users, catalog, content, practice, exams, progress, access, leads, audit
│   │   ├── db.ts                Prisma client
│   │   └── authz.ts             requireUser / requireRole / requireEntitlement
│   ├── components/              shared UI components
│   └── lib/                     shared utilities, Zod schemas
├── scripts/                     content import/validation scripts
├── tests/
│   ├── unit/
│   ├── integration/             against a disposable Postgres
│   └── e2e/                     Playwright
├── docker-compose.yml           local Postgres (dev + test databases)
├── .env.example
└── package.json
```

## 6. Roles and permissions

| Capability | Guest | Student | Editor | Reviewer | Admin |
|---|:-:|:-:|:-:|:-:|:-:|
| Landing page, free quiz, join waitlist | ✓ | ✓ | ✓ | ✓ | ✓ |
| Register / manage own profile | ✓ (register) | ✓ | ✓ | ✓ | ✓ |
| Practice, exams, progress (with active access) | | ✓ | ✓ | ✓ | ✓ |
| Report a content problem | | ✓ | ✓ | ✓ | ✓ |
| Create/edit drafts (questions, modules, sources) | | | ✓ | ✓ | ✓ |
| Submit for review | | | ✓ | ✓ | ✓ |
| Approve → VERIFIED / request changes | | | | ✓ | ✓ |
| Publish / unpublish / archive | | | | ✓ | ✓ |
| Manage categories and exam blueprints | | | | | ✓ |
| Manage users, roles, access grants | | | | | ✓ |
| View platform stats, export leads | | | | | ✓ |

- Roles are hierarchical in the table above, but checks are by **capability** (`can(user, "content.review")`), so
  the mapping can change without touching call sites.
- **Four-eyes rule** (setting, default **on**): a reviewer cannot verify a question they authored. With a one-person
  team it can be turned off, and the review record then shows self-review. **Decision open:** who the technical
  reviewer is.
- Staff (editor and above) can preview all content without an entitlement.

## 7. Security baseline

- Every route handler and server action starts with an authorisation check from `server/authz.ts`; a lint rule or
  test checks that admin routes are guarded.
- All input validated with Zod; Prisma parameterises queries.
- Passwords hashed by the auth library (scrypt/argon2); sessions in httpOnly, secure, sameSite cookies.
- Rate limits on login, registration, password reset, lead capture and free-quiz submit.
- Paid content checked server-side against `Entitlement` (active and not expired).
- No answer keys in client bundles or in API responses before answering/submission.
- Secrets only in environment variables; `.env` git-ignored; `.env.example` committed.
- Audit log for content status changes, role changes and access grants.
- Security headers (CSP, HSTS, frame-ancestors) set in Next.js config.
- Interim (M1): `/admin` is a single-owner dashboard behind `ADMIN_PASSWORD` (`src/server/admin-auth.ts`), with an
  HMAC-signed, HttpOnly, SameSite=Strict session cookie and a login rate limit. It is replaced by role checks when
  accounts arrive. First-party statistics (`AnalyticsEvent`) store no IP address or personal data.

## 8. Testing strategy

| Layer | Tool | What it covers |
|---|---|---|
| Unit | Vitest | Scoring, blueprint question selection, recommendation rules, status transition rules, Zod schemas, permission map. |
| Integration | Vitest + Docker Postgres (separate `test` database, reset per run) | Module functions against a real database: publish guard, versioning, entitlement checks, exam deadline enforcement, answer-key never returned early. |
| API / authorisation | Vitest calling route handlers | Each endpoint: unauthenticated → 401, wrong role → 403, valid → 2xx. |
| End-to-end | Playwright (mobile and desktop viewports) | Critical journeys: free quiz → sign-up; register → practice → mock exam → review; editor drafts → reviewer verifies → publish → student sees it. |
| Content | JSON Schema validation script in CI | Every file in `content/question-bank/` is valid; exactly one correct option; VERIFIED/PUBLISHED items have a source and reviewer. |
| Accessibility | Playwright + axe | Key pages have no serious violations. |

CI (GitHub Actions or similar) runs lint, typecheck, unit, integration, content validation and build on every push;
end-to-end on the main branch and before deploy.

## 9. Development environment requirements

- Node.js LTS (v26 installed) and npm.
- Docker Desktop (for PostgreSQL dev and test databases).
- git.
- Optional: VS Code with ESLint, Prettier, Prisma and Tailwind extensions.
- Environment variables (`.env.example` at M0): `DATABASE_URL`, `DATABASE_URL_TEST`, `BETTER_AUTH_SECRET`,
  `APP_URL`, `EMAIL_PROVIDER_KEY` (later), `STRIPE_*` (later).

Commands (planned for M0):

| Command | Does |
|---|---|
| `docker compose up -d` | Start local Postgres |
| `npm run dev` | Run the app |
| `npm run db:migrate` / `npm run db:seed` | Apply migrations / seed reference data |
| `npm test` | Unit + integration tests |
| `npm run test:e2e` | Playwright tests |
| `npm run content:validate` | Validate question JSON files |
