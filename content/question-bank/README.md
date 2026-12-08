# Question Bank (authoring format)

Until the admin interface exists (milestone M3), questions are written here as JSON files, one question per file,
and reviewed through pull requests. M3 adds an importer that loads them into the database by `key`.

## Rules

- One file per question, named after its key: `LP-SAF-0001.json`.
- Must validate against [question.schema.json](question.schema.json) (CI check from M0: `npm run content:validate`).
- `category` must be a slug from [../categories/categories.json](../categories/categories.json); the key's middle
  part is that category's code.
- Follow [../content-verification.md](../content-verification.md). Status VERIFIED or PUBLISHED needs ≥ 1 source
  (from [../../research/official-references.md](../../research/official-references.md)), a reviewer and a review
  date.
- AI-assisted drafts: `"aiAssisted": true`, status DRAFT. Only a human reviewer moves them forward.
- Only VERIFIED/PUBLISHED questions with `"isFreeSample": true` can appear on the landing page and free quiz.
- Files starting with `_` are templates and are ignored by the importer.

## Example

[_TEMPLATE.example.json](_TEMPLATE.example.json) is the illustrative question from the project brief, as an
unverified DRAFT with TODOs. It is not an official exam question.

## Target

About 100–150 verified questions before the beta, spread across categories. At least 10 free-sample questions are
needed before the landing page (M1) can go live. Quality and traceability come before volume.
