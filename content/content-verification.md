# Content Verification Workflow

> Applies to every question and learning module. Last updated: 2026-12-08.

## Principles

1. **Original.** Written by us from a concept found in a legitimate source. Never copied or lightly reworded from
   a competitor, textbook question set, Quizlet deck or leaked exam.
2. **Traceable.** Every VERIFIED or PUBLISHED item cites at least one source with a locator (section, page,
   paragraph).
3. **Reviewed by a human.** AI may help draft, categorise or check wording, but an AI-assisted item is flagged
   `aiAssisted: true` and gets the same review as any other. No AI output is ever published unreviewed.
4. **License-specific.** Every item belongs to one license (`NJ_BLACK_SEAL_LP`). Do not reuse HP or engineer-grade
   content without re-review for LP.
5. **Never labelled as an official exam question.**

## Statuses

| Status | Meaning | Who moves it |
|---|---|---|
| DRAFT | Being written | Editor |
| NEEDS_REVIEW | Complete, waiting for technical review | Editor |
| VERIFIED | Reviewer confirmed correctness against the source | Reviewer |
| PUBLISHED | Visible to students | Reviewer / admin |
| ARCHIVED | Withdrawn (wrong, outdated, duplicate) | Reviewer / admin |

Rule: the reviewer should not be the author (four-eyes). If the team is one person for now, record "self-review" in
the review notes, and re-review those items once a second reviewer is available.

## Production steps

1. Pick a topic from the category list (proposed until the syllabus is validated against official materials).
2. Find a reliable reference; add it to [../research/official-references.md](../research/official-references.md)
   if new.
3. Extract the technical concept.
4. Write an original question stem (one clear question, no trick wording).
5. Write one correct option and 3 plausible distractors (2–5 options allowed; 4 is normal).
6. Verify the correct answer against the source.
7. Write the explanation and a short rationale for each wrong option.
8. Attach source reference(s) with locator.
9. Set difficulty and category. Submit for review.
10. Reviewer checks (below), then approves or requests changes. Publish.

## Writing guidelines

- One best answer. No "all of the above" / "none of the above". No double negatives.
- Distractors must be plausible to a candidate who hasn't learned the concept, and clearly wrong to one who has.
- Options roughly equal in length and grammatical form; avoid giving the answer away by length.
- Use units consistently (psi, °F) and state assumptions in calculation questions.
- Plain English; working vocabulary of a boiler room. Define abbreviations on first use.
- Don't state NJ-specific legal facts (pressures, license limits, fees, exam rules) unless the fact is VERIFIED in
  [../research/licensing-requirements.md](../research/licensing-requirements.md).
- Explanations teach: say why the answer is right, and what the misconception behind a likely wrong answer is.

## Reviewer checklist

- [ ] Correct answer is right according to the cited source (open the source, check the locator).
- [ ] Exactly one option is correct; no distractor is arguably correct.
- [ ] Applies to low-pressure boilers / the LP license (not HP-only content).
- [ ] Stem is clear and unambiguous; no trick wording.
- [ ] Explanation is accurate and consistent with the source.
- [ ] Original wording; not copied from any source or competitor.
- [ ] Category and difficulty are sensible.
- [ ] No unverified official-exam or legal claim.
- [ ] If `aiAssisted`, the reviewer has checked every statement, not just the answer.

## Corrections after publication

A reported error moves the item to review. If wrong, unpublish immediately, fix as a new version, re-review,
republish. Log the fix in the item's `changeNote`.
