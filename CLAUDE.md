# CLAUDE.md

Exam-prep platform for **NJ Black Seal Low Pressure boiler operator** candidates. Read
[PROJECT_CONTEXT.md](PROJECT_CONTEXT.md) first.

## Rules that override convenience

- Never state official exam or licensing facts (format, question count, time limit, passing score, eligibility)
  unless they are VERIFIED in [research/licensing-requirements.md](research/licensing-requirements.md). Otherwise
  label them unverified.
- Never mark AI-drafted questions VERIFIED or PUBLISHED. Only a human reviewer can. AI drafts get `aiAssisted: true`
  and status DRAFT.
- Never copy questions from competitors, textbooks or exam dumps.
- Never hardcode exam rules; they belong in exam blueprints.
- Never send correct answers to the client before the user answers (practice) or submits (exam).
- Keep every question tied to one license (`NJ_BLACK_SEAL_LP` for now).

## Tooling notes

- Next.js 16 conventions differ from older versions: see @AGENTS.md and `node_modules/next/dist/docs/`.
- Run Next through the npm scripts (`npm run dev|build|start|typecheck`), never `npx next` directly:
  `scripts/next.mjs` handles machines where Windows blocks Next's native compiler.
- Integration tests use `DATABASE_URL_TEST` only; never point tests at the dev database.

## Working process

- Work milestone by milestone ([ROADMAP.md](ROADMAP.md)). After each: run tests, add an entry to
  [docs/development-log.md](docs/development-log.md), update docs, and stop for review before the next milestone.
- Stack and structure: [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md). Data model:
  [docs/database-schema.md](docs/database-schema.md). API: [docs/api-documentation.md](docs/api-documentation.md).
