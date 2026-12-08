# Project Context

> Working name: **BoilerPass** (placeholder, product name not decided).
> Last updated: 2026-12-08

## What we are building

An online exam-preparation platform for US boiler operator licensing exams. The first and only market for now is
**New Jersey Black Seal, Low Pressure Boiler Operator (LP)**.

The platform offers structured study modules, original multiple-choice practice questions with sourced explanations,
timed mock exams, and progress / weak-topic tracking. It is mobile-friendly and self-study.

## The immediate objective

Not a big EdTech platform. **Prove that a small group of real candidates will use and pay for an accurate, useful
preparation product.** Engineering effort follows evidence:

1. Month 1: validate demand (research, interviews, landing page + 10-question free quiz, pre-sale interest).
2. Month 2: build the MVP **only if** Month 1 shows a meaningful demand signal.
3. Month 3: private beta, first customers, business evaluation.

See [ROADMAP.md](ROADMAP.md).

## Positioning

*An accurate, structured, New Jersey-specific boiler operator exam preparation platform.*

We compete on **accuracy and learning quality**, not question volume:

1. Original questions, never copied exam dumps.
2. Explanations backed by traceable references.
3. Strict separation between license categories.
4. Topic-structured preparation.
5. Realistic practice exams, clearly labelled as unofficial unless the format is verified.
6. Useful performance and weak-topic tracking.
7. Works well on a phone.

## Licensing scope: do not mix these up

| License / grade | Status in this project |
|---|---|
| NJ Black Seal, Low Pressure Boiler Operator (LP) | **Initial product** |
| NJ Black Seal, High Pressure Boiler Operator (HP) | Possible later expansion |
| NJ Blue / Red / Gold Seal (engineer grades) | Possible later expansion |
| Blue Seal (refrigeration, depending on equipment class) | Out of scope; note the name collision |
| Other states (OH, MA, NYC, ...) | Long-term vision only |

Every question, module, and exam blueprint is tied to exactly one **jurisdiction + license**. There is no generic
shared question bank.

## Target users

NJ candidates for the Black Seal LP exam: building maintenance workers, superintendents, boiler operators, facility
staff (hospitals, schools, commercial buildings).

The product must never imply that buying it replaces NJDOL eligibility, experience, or application requirements.

## Non-negotiable working rules

These apply to everyone on the project, including AI assistants.

1. **Never invent official licensing or exam requirements.** Anything about the official exam (format, question
   count, time limit, passing score, eligibility) lives in
   [research/licensing-requirements.md](research/licensing-requirements.md) with a verification status, and the
   product may only present it as fact once it is marked VERIFIED with a source.
2. **Never publish AI-generated content without human verification against a source.**
3. **Never copy** competitor question banks, copyrighted textbook questions, or leaked exam material. Never present
   our questions as actual exam questions.
4. **Keep facts and assumptions apart.** Mark hypotheses (pricing, demand, syllabus) as hypotheses.
5. **No hardcoded exam rules.** Exam format is data (an exam blueprint), labelled official or unofficial.
6. **Stay low-cost until demand is demonstrated.**

## Key business risks (keep visible)

1. NJ exam candidate volume is unknown (an OPRA request is planned).
2. Willingness to pay for digital-only prep is not proven.
3. The existing digital price anchor is about $30.
4. Training providers already offer instructor-led prep.
5. Official exam specifications are not yet verified (sources conflict).
6. Incorrect technical answers would destroy trust.
7. Every new state needs its own regulatory research and content validation.
8. SEO and B2B acquisition are slow.

## Document map

| File | Purpose |
|---|---|
| [PRODUCT_REQUIREMENTS.md](PRODUCT_REQUIREMENTS.md) | Features, priorities, acceptance criteria |
| [ROADMAP.md](ROADMAP.md) | Business roadmap and engineering milestones |
| [TECHNICAL_ARCHITECTURE.md](TECHNICAL_ARCHITECTURE.md) | Stack, architecture, folder structure, roles, environment, testing |
| [docs/database-schema.md](docs/database-schema.md) | Data model |
| [docs/api-documentation.md](docs/api-documentation.md) | API endpoint plan |
| [docs/development-log.md](docs/development-log.md) | What was done, when, and what is open |
| [research/](research/) | Market, competitors, official references, licensing facts register |
| [content/](content/) | Question authoring format, categories, verification workflow |
