# Development Log

Newest first. Each milestone entry: what was done, tests run, open issues, decisions needed.

---

## 2026-12-08: M0 project setup ✅

**Done**
- git repository (`main`); `.gitignore`, `.gitattributes` (LF), `.editorconfig`, README.
- Next.js 16.5.1 (App Router, `src/`, TypeScript strict), React 19.3.1, Tailwind CSS 4.3.3 via PostCSS, ESLint 10
  (Next config + Prettier), Prettier 3.10.
- Placeholder home page: names the license, says "in development", independent and unofficial. No exam facts.
- PostgreSQL 17 in Docker (`docker-compose.yml`, host port 5433) with `boilerpass` and `boilerpass_test` databases.
- Prisma 7.10.1 (`prisma.config.ts`, `prisma-client` generator → `src/generated/prisma`, `@prisma/adapter-pg`). No
  models yet (M2). `src/server/prisma-client.ts` and `src/server/db.ts`.
- Vitest 5.1.2 with `unit` and `integration` projects. Integration tests run against `DATABASE_URL_TEST` only, apply
  migrations first, and check they are connected to `boilerpass_test`.
- Playwright 1.65.2, desktop and mobile (Pixel 7) Chrome. Dev server locally, production build in CI.
- Content validator: `npm run content:validate` (Ajv, JSON Schema 2020-12, plus category/key/file-name/TODO checks).
- GitHub Actions CI: lint, format, typecheck, content validation, unit + integration (Postgres service), e2e.

**Tests** (on a clean copy of the repo with a fresh `npm ci`): lint ✓, format ✓, typecheck ✓, content validation ✓
(1/1), unit + integration 13/13 ✓, e2e 2/2 ✓ (production build). CI has not run yet: there is no GitHub remote.

**Issues found and how they were handled**
- **Windows Application Control blocks Next's native compiler** (`@next/swc-win32-x64-msvc`) on this machine; other
  native modules load. Next's built-in WebAssembly fallback is broken on Windows (bad path for the installed
  package; the download step can't spawn `npm`). Added `scripts/next.mjs`: when the native binary is blocked it
  points Next at `@next/swc-wasm-nodejs` (pinned to the `next` version) and uses webpack, because Turbopack needs the
  native binary. Nothing about Windows security settings was changed. Costs: slower local builds (e2e production
  build took ~1.5 min), and local builds use webpack while CI uses Turbopack. The wrapper relies on Next's
  `NEXT_TEST_WASM_DIR` variable, an internal hook that could change in a Next upgrade; re-test after upgrading.
- **npm 11.20 skips dependency install scripts until approved** (`@prisma/engines`, `esbuild`, `prisma`). Everything
  works without them (Prisma 7 needs no engine download; Vitest/Playwright don't use that esbuild). Left
  unapproved; approve with `npm install-scripts approve <pkg>` only if something needs it.
- **`npm audit`: 3 high-severity advisories** in `effect` (ReDoS), pulled in by the Prisma 7 CLI (dev dependency
  only, not in the app bundle). The only "fix" npm offers is downgrading to Prisma 6. Left as is; re-check when
  Prisma 8 is stable (currently a release candidate).
- Typecheck runs `next typegen` first, because Next 16's `LayoutProps` / `PageProps` globals are generated types.

**Open**
- Create a GitHub repository and push, so CI runs.
- Decisions still open from planning: name, pre-sales, technical reviewer, email/analytics/hosting providers.

---

## 2026-12-08: Planning documents (pre-M0)

**Done**
- Inspected environment: Windows 11, Node 26.13 / npm 11.20, Docker 29.9, Python 3.12, git 2.56. Project folder was
  empty and not a git repository. No local PostgreSQL (will use Docker).
- Wrote the planning set: PROJECT_CONTEXT, PRODUCT_REQUIREMENTS, ROADMAP, TECHNICAL_ARCHITECTURE, CLAUDE.md,
  docs/database-schema, docs/api-documentation, research/* (templates and facts register), content/* (verification
  workflow, question JSON schema and template, proposed categories).

**Tests**: none (no code yet).

**Decisions proposed (awaiting review)**
- Stack: Next.js + TypeScript, PostgreSQL + Prisma, Better Auth, Zod, Tailwind, Vitest + Playwright.
- Modular monolith; exam rules as data (`ExamBlueprint`), never hardcoded.
- Content admin (M3) moved ahead of the student interface, because verified content is on the critical path.
- Questions authored as JSON in `content/question-bank/` until the admin UI exists.
- First code milestone after setup is the validation landing page (M1), not the full MVP.

**Open questions**
- Product name and domain.
- Pre-sales yes/no; refund terms; delivery date.
- Who is the technical reviewer (licensed operator or instructor)?
- Email, analytics and hosting providers.
- Every licensing fact in research/licensing-requirements.md is still UNVERIFIED.
