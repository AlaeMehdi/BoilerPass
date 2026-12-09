# Development Log

Newest first. Each milestone entry: what was done, tests run, open issues, decisions needed.

---

## 2026-12-09: Trade photos on the landing page

- New section `OnTheJob` under the hero: three free Unsplash photos (Unsplash License, commercial use allowed),
  self-hosted in `public/photos/` and served through `next/image` (no third-party request, so the privacy notice is
  unchanged). Photographers: ThisisEngineering, Hakan Çınar, Raymond Sime; each photo is credited with a link.
- The photos show the trade, not BoilerPass users: no names, quotes or results attached to them. The technician photo
  was cropped to drop a company logo on the vest.
- The copy names only topics that exist in `content/categories` (controls, safety, water treatment, NJ regulations).
- Tests: lint, typecheck, unit + integration 63/63, e2e 18/18. Checked at desktop and mobile widths.

## 2026-12-09: Production database connected

- Neon installed through the Vercel integration (Free plan) with the custom prefix `BOILERPASS_`, so production had
  `BOILERPASS_DATABASE_URL` instead of `DATABASE_URL` and every write failed. The app and the build's migration step
  now accept both names (`src/server/database-url.ts`, `scripts/vercel-build.mjs`); unit tests cover the order.
- Production check after deploy: waitlist sign-up with `prod-signup-test-20261209@example.com` (visit tagged
  `utm_source=prod-check-20261209`) showed the success message, so the row was written. To delete it from the Neon SQL
  editor: `DELETE FROM "Lead" WHERE email = 'prod-signup-test-20261209@example.com';` and
  `DELETE FROM "AnalyticsEvent" WHERE source = 'prod-check-20261209';`.
- `ADMIN_PASSWORD` is set in Production; `/admin` shows the sign-in form.
- A separate Neon project (`icy-smoke-38401650`) was linked locally with the Neon CLI before the integration was
  installed; production doesn't use it. Neon agent skills (`neon`, `neon-postgres`) and the Neon MCP server (OAuth)
  were installed for Claude Code.

---

## 2026-12-09: Owner dashboard (/admin) and first-party statistics

Requested after the M1 freeze, to follow marketing results without Vercel Pro.

**Done**
- `AnalyticsEvent` table (migration `20261209120000_analytics_events`, also adds `Lead.referrer`): event, path,
  source label, device, whitelisted metadata. No IP, User-Agent, email or visitor id stored; bots skipped.
- `POST /api/track` for `page_view` and `pricing_clicked` (sendBeacon, Zod, same-origin, 60/min/IP in memory, 4 KB).
  `quiz_started`, `quiz_completed` and `waitlist_submitted` are recorded by the server actions with `after()`, so
  they can't be inflated from the browser and never slow the action down. Vercel Analytics events are kept.
- The browser remembers the first source of the visit (utm tags, referrer) in sessionStorage, so quiz and sign-up
  events and the lead are attributed to it. `/admin` page views are never counted (ours or Vercel's).
- `/admin`: password sign-in against `ADMIN_PASSWORD` (≥ 12 characters, constant-time compare, 10 tries/15 min,
  HMAC-signed 12 h cookie: HttpOnly, Secure in production, SameSite=Strict, path /admin). Dashboard with 4 key
  numbers, sources (page views, sign-ups, sign-up rate), phones vs computers, latest 200 sign-ups, period filter
  (7 days, 30 days, all) and `GET /admin/export` CSV (formula injection neutralised). noindex.
- Privacy notice updated (what the statistics record, session storage). README section "Admin dashboard".

**Tests**: lint, format, typecheck, content 11/11, unit + integration 61/61, e2e 18/18. New unit tests (attribution, CSV, session tokens), integration (`analytics.test.ts`) and
e2e (`admin.spec.ts`: visit recorded, wrong/right password, export locked then working, sign-out).

**Open**
- Production still needs the Neon database connected (see 2026-12-08), then `ADMIN_PASSWORD` set and a redeploy.
- Rate limits are per server instance (in memory); fine for validation traffic.

---

## 2026-12-08: M1 closed and code frozen

**Done**
- Vercel Web Analytics: `<Analytics />` in the root layout (cookieless page views) and three custom events via
  `src/lib/analytics.ts`: `quiz_started` (question count), `quiz_completed` (correct, total, percent) and
  `waitlist_submitted` (plan clicked, whether the visitor took the quiz). No email or other personal data is sent.
  Privacy notice updated to say so.
- Gumroad switch: variables renamed to `NEXT_PUBLIC_GUMROAD_BASIC_URL` (Question Bank, $29) and
  `NEXT_PUBLIC_GUMROAD_PRO_URL` (Full Prep, $49). With both links (https), a delivery date and refund terms set, the
  pricing cards show "Pre-order on Gumroad" and the badge reads "Pre-order"; otherwise "Notify me". README section
  "Opening pre-orders" lists the four variables and the redeploy step.
- E2E: two assertions that wait on a server action now allow 15 s (first call compiles on the dev server).

**Tests**: lint, format, typecheck, content 11/11, unit + integration 47/47, e2e 16/16 (run twice).

**Not done, on purpose**: the request to publish the 10 AI-drafted questions with a "Verified against N.J.A.C. 12:90
& ASME Section IV" banner. No human has reviewed them and ASME Section IV was never consulted, so the claim would be
false, and project rules only let a human reviewer mark questions VERIFIED or PUBLISHED. The production quiz stays
"not open yet" until a reviewer signs off.

**Production check (after deploy of 09e490a)**
- Web Analytics is on: the analytics script and page-view beacon return 200.
- Sample quiz shows "not open yet", as intended (no reviewed questions).
- Waitlist sign-up with a test address (`prod-signup-test-20261208@example.com`) **failed** with the generic
  "Something went wrong on our side" error, so nothing was stored. The database write fails in production; the most
  likely cause is that no Neon database is connected to the Production environment (the build then skips migrations
  and the app has no `DATABASE_URL`). Vercel logs were not accessible from this session to confirm.

**Open (business)**
- **Blocking for marketing**: connect Neon to the Vercel project (Storage → Neon, Production environment ticked),
  redeploy, then repeat the test sign-up.
- Custom analytics events appear only on Vercel Pro (page views work on Hobby).
- Review the 10 questions (name and date of reviewer recorded in each file), then publish.
- Gumroad products and the four environment variables, then redeploy.

**Code freeze**: no new development until first user feedback.

---

## 2026-12-08: First deployment (Vercel)

**Done**
- Code pushed to GitHub (`AlaeMehdi/BoilerPass`, branch `main`). Vercel project `boilerpass` imported by the owner;
  live at https://boilerpass.vercel.app. Every push to `main` redeploys.
- `vercel.json` + `scripts/vercel-build.mjs`: the build runs `prisma migrate deploy` (using Neon's direct URL when
  present) before `next build`, and skips migrations with a warning when no database is connected.
- Fix found in production: the database client was created when the server-actions module loaded, so a missing
  `DATABASE_URL` broke every action, including the quiz. It is now created on first use (`getDb()`).

**Checked live**: home page, logo, favicon, privacy page; quiz shows "isn't open yet" (correct: no reviewed
questions yet).

**Open**
- Connect the Neon database in Vercel (Storage) and redeploy, then test one real signup.
- Vercel Hobby plan is for non-commercial use; move to Pro before taking pre-orders.
- The Vercel connection used here has no access to the owner's team, so build/runtime logs are checked in the
  Vercel dashboard for now.

---

## 2026-12-08: M1 landing page visual design

**Done**
- Brand kit (`logo.jpeg`, supplied by the owner) applied: navy `#1A365D`, orange `#FF6B35`, slate `#4A5568`,
  white. Header lockup and footer logo cropped from the kit into `public/brand/`; favicon (`src/app/favicon.ico`,
  16/32/48 px), `icon.png` and `apple-icon.png` made from the kit's round icon.
- Type: Big Shoulders (headings) and Atkinson Hyperlegible Next (body, chosen for legibility on phones), self-hosted
  through `next/font`.
- The gauge from the logo is the page's motif: a 3D layered gauge in the hero (extruded bezel, floating needle,
  glass), and the quiz's progress meter and score dial.
- Eligibility checklist laid out as a log sheet; unconfirmed NJDOL facts on an equipment-style tag.
- Mobile: thumb-reach action bar after the hero (hidden over the quiz and signup form), 44px+ tap targets, safe-area
  padding.
- Motion: hero entrance sequence, needle sweep, scroll reveals, 3D tilt (pointer) and sway (touch), 3D card turns
  between quiz questions, score flip-up, drawn checkmark on signup. All of it is turned off under
  `prefers-reduced-motion`.

**Tests**: lint ✓, format ✓, typecheck ✓, content 11/11 ✓, unit + integration 47/47 ✓, e2e 16/16 ✓ (desktop +
mobile). The privacy-link e2e test now waits for the first-visit compile of `/privacy` on the dev server.

---

## 2026-12-08: M1 validation landing page 🟡 (built, awaiting review)

**Done**
- Landing page at `/`: header, hero, "Am I eligible?" checklist, 10-question sample quiz, pricing, waitlist form,
  footer with disclaimer. Privacy notice at `/privacy`.
- **Eligibility checklist** (`src/lib/eligibility.ts`): six items, each from a VERIFIED fact in
  `research/licensing-requirements.md` (F-5, F-6, F-7, F-19, F-21) with its N.J.A.C. citation. A separate "Waiting
  for NJDOL confirmation" box lists what is not verified for LP: question count, time limit, passing score (65% vs
  66% sources conflict, neither confirmed for LP), paper or computer, test sites, official outline.
- **Sample quiz**: questions come from `content/question-bank` on the server; the answer key never reaches the
  browser. Scoring is server-side and returns explanations and sources. Results saved to `FreeQuizResult`.
- **10 AI-drafted questions** (LP-REG-0001..0005, LP-SAF-0001..0002, LP-PRT-0001, LP-CMP-0001, LP-CTL-0001):
  status NEEDS_REVIEW, `aiAssisted: true`, original wording. The REG questions cite verified N.J.A.C. 12:90
  sections. The ASME questions cite REF-014 (ASME Section IV), which the project has **not accessed**: every
  paragraph locator is marked for the reviewer to confirm.
- Drafts show in the quiz only when `SHOW_UNREVIEWED_QUESTIONS="true"` and not in production, with a banner.
  Production serves only VERIFIED/PUBLISHED, so today it shows "The free quiz isn't open yet".
- **Waitlist**: email + required consent (exact text stored) → `Lead`; plan interest, UTM and quiz result linked.
  Idempotent on email. Honeypot field and in-memory rate limits (quiz 20/min, waitlist 10/min per IP).
- **Pricing**: $29 Question Bank, $49 Full Prep (90 days), both labelled planned. Pre-order buttons appear only
  when both Gumroad https links, a delivery date and refund terms are configured.
- Schema: `Lead`, `FreeQuizResult` (migration `20261208145425_m1_leads_and_quiz_results`). Security headers in
  `next.config.ts`.

**Tests**: lint ✓, format ✓, typecheck ✓, content validation 11/11 ✓, unit + integration 47/47 ✓, e2e 16/16 ✓ on
the dev server and on the production build (desktop + mobile). E2E uses fixture questions
(`tests/fixtures/question-bank`, fake VERIFIED) and the test database. Checked by hand on localhost:3000 with the
real drafts: banner shows, questions load.

**Open / decisions needed**
- A qualified human must review the 10 drafts (and confirm ASME Section IV locators against the actual code edition)
  before any can be VERIFIED. Section VI is the next standard to obtain.
- A human should check the N.J.A.C. locators behind the eligibility checklist before the page goes public.
- Gumroad product links, delivery date, refund terms, public contact email: not set.
- Analytics (LP-8): provider not chosen, no events yet.
- Rate limiter is per instance; replace before running more than one instance. No Content-Security-Policy yet.
- Not deployed (M1 "done when" needs a host and visible conversion events).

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
