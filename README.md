# BoilerPass (working name)

Exam-preparation platform for the **New Jersey Black Seal Low Pressure boiler operator** license. Start with
[PROJECT_CONTEXT.md](PROJECT_CONTEXT.md); the plan is in [ROADMAP.md](ROADMAP.md) and the design in
[TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md).

## Requirements

- Node.js 22 or newer (developed on 26) and npm
- Docker Desktop (local PostgreSQL)
- git

## Getting started

```powershell
npm install
Copy-Item .env.example .env
npm run db:up
npm run dev
```

The app runs at http://localhost:3000. The local database listens on port **5433** (so it doesn't clash with another
Postgres) and has two databases: `boilerpass` (development) and `boilerpass_test` (integration tests).
Apply migrations to the development database with `npx prisma migrate deploy`.

Landing-page settings in `.env` (see `.env.example`):

- `SHOW_UNREVIEWED_QUESTIONS="true"` lets the free quiz use NEEDS_REVIEW drafts **in development only**, with a
  banner. Production ignores it and only ever serves VERIFIED or PUBLISHED questions.
- `NEXT_PUBLIC_GUMROAD_QUESTION_BANK_URL`, `NEXT_PUBLIC_GUMROAD_FULL_PREP_URL`, `NEXT_PUBLIC_PRESALE_DELIVERY_DATE`,
  `NEXT_PUBLIC_PRESALE_REFUND_TERMS`: the pre-order buttons appear only when all four are set (https links).
  Otherwise pricing shows "Notify me when pre-orders open".
- `NEXT_PUBLIC_CONTACT_EMAIL`: shown in the privacy notice.

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve it |
| `npm run lint` · `npm run typecheck` · `npm run format:check` | Static checks (`npm run format` fixes formatting) |
| `npm test` | Unit + integration tests (integration needs `npm run db:up`) |
| `npm run test:unit` · `npm run test:integration` | One suite only |
| `npm run test:e2e` | Playwright, desktop and mobile Chrome (starts the app itself) |
| `npm run content:validate` | Validate `content/question-bank/*.json` |
| `npm run db:up` · `npm run db:down` | Start / stop local Postgres |
| `npm run db:migrate` | Create and apply a migration (development) |

First time running end-to-end tests: `npx playwright install chromium`.

## Project layout

```
content/       question authoring (JSON) and verification workflow
docs/          database schema, API plan, development log
research/      market, competitors, official references, licensing facts register
prisma/        Prisma schema and migrations
scripts/       content validation, Next.js launcher
src/app/       Next.js routes
src/server/    domain modules and database access
tests/         unit, integration, e2e
```

## Deploying (Vercel + Neon)

1. On vercel.com, **Add New → Project** and import this GitHub repository. Keep the defaults: `vercel.json`
   sets the framework and the build command (`node scripts/vercel-build.mjs`).
2. In the project, **Storage → Create Database → Neon** and connect it to the project. This adds
   `DATABASE_URL` (pooled, used by the app) and `DATABASE_URL_UNPOOLED` (direct, used for migrations).
3. **Redeploy.** The build runs `prisma migrate deploy` before `next build`. Without a database it skips the
   migrations with a warning; the page works but the waitlist can't save signups.
4. Optional environment variables: the Gumroad links, delivery date, refund terms and contact email (see
   `.env.example`). Never set `SHOW_UNREVIEWED_QUESTIONS` in production; it is ignored there anyway.

Every push to `main` deploys to production; other branches get preview deployments.

## Windows note: blocked Next.js compiler

On some Windows machines, Application Control (for example Smart App Control) blocks Next.js's native compiler
(`@next/swc-win32-x64-msvc`). `scripts/next.mjs` detects this and runs Next with the official WebAssembly compiler
(`@next/swc-wasm-nodejs`) and webpack instead of Turbopack. It is slower, but nothing about the machine's security
settings is changed. Elsewhere the wrapper changes nothing. **When upgrading `next`, upgrade `@next/swc-wasm-nodejs`
to the same exact version.**
