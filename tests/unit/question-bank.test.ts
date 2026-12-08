import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  QUIZ_SIZE,
  QuizAnswerError,
  isEligibleForFreeQuiz,
  loadCategories,
  loadQuestionBank,
  questionBankDir,
  scoreQuiz,
  selectFreeQuiz,
  toPublicQuestion,
  unreviewedAllowed,
  type Question,
} from "@/server/modules/content/question-bank";

const categories = loadCategories();

function makeQuestion(n: number, overrides: Partial<Question> = {}): Question {
  return {
    key: `LP-SAF-${String(n).padStart(4, "0")}`,
    category: "boiler-safety",
    difficulty: "easy",
    status: "VERIFIED",
    isFreeSample: true,
    stem: `Question number ${n}?`,
    options: [
      { text: "A", correct: false, rationale: "wrong" },
      { text: "B", correct: true, rationale: "right" },
      { text: "C", correct: false },
    ],
    explanation: "Because B is right, per the cited section.",
    sources: [{ ref: "REF-001", locator: "12:90-8.3", note: "internal reviewer note" }],
    ...overrides,
  };
}

const tenVerified = () => Array.from({ length: QUIZ_SIZE }, (_, i) => makeQuestion(i + 1));

describe("unreviewedAllowed", () => {
  it("is on only outside production with the flag set", () => {
    expect(unreviewedAllowed({ NODE_ENV: "development", SHOW_UNREVIEWED_QUESTIONS: "true" })).toBe(
      true,
    );
    expect(unreviewedAllowed({ NODE_ENV: "development" })).toBe(false);
    expect(unreviewedAllowed({ NODE_ENV: "development", SHOW_UNREVIEWED_QUESTIONS: "1" })).toBe(
      false,
    );
  });

  it("is always off in production, even with the flag set", () => {
    expect(unreviewedAllowed({ NODE_ENV: "production", SHOW_UNREVIEWED_QUESTIONS: "true" })).toBe(
      false,
    );
  });
});

describe("isEligibleForFreeQuiz", () => {
  it("accepts reviewed free samples", () => {
    expect(isEligibleForFreeQuiz(makeQuestion(1), false)).toBe(true);
    expect(isEligibleForFreeQuiz(makeQuestion(1, { status: "PUBLISHED" }), false)).toBe(true);
  });

  it("rejects questions not marked as free samples", () => {
    expect(isEligibleForFreeQuiz(makeQuestion(1, { isFreeSample: false }), true)).toBe(false);
  });

  it("accepts NEEDS_REVIEW only when unreviewed questions are allowed", () => {
    const q = makeQuestion(1, { status: "NEEDS_REVIEW" });
    expect(isEligibleForFreeQuiz(q, false)).toBe(false);
    expect(isEligibleForFreeQuiz(q, true)).toBe(true);
  });

  it("never accepts DRAFT or ARCHIVED", () => {
    expect(isEligibleForFreeQuiz(makeQuestion(1, { status: "DRAFT" }), true)).toBe(false);
    expect(isEligibleForFreeQuiz(makeQuestion(1, { status: "ARCHIVED" }), true)).toBe(false);
  });
});

describe("selectFreeQuiz", () => {
  it("returns QUIZ_SIZE questions when enough are eligible", () => {
    const quiz = selectFreeQuiz([...tenVerified(), makeQuestion(11)], false);
    expect(quiz).toHaveLength(QUIZ_SIZE);
    expect(new Set(quiz.map((q) => q.key)).size).toBe(QUIZ_SIZE);
  });

  it("returns nothing when fewer than QUIZ_SIZE are eligible", () => {
    const questions = tenVerified();
    questions[0] = { ...questions[0], status: "NEEDS_REVIEW" };
    expect(selectFreeQuiz(questions, false)).toEqual([]);
    expect(selectFreeQuiz(questions, true)).toHaveLength(QUIZ_SIZE);
  });
});

describe("toPublicQuestion", () => {
  it("does not leak the answer key, rationales, explanation or sources", () => {
    const pub = toPublicQuestion(makeQuestion(1), categories);
    const json = JSON.stringify(pub);
    expect(json).not.toContain("correct");
    expect(json).not.toContain("rationale");
    expect(json).not.toContain("Because B is right");
    expect(json).not.toContain("REF-001");
    expect(pub.options).toEqual(["A", "B", "C"]);
    expect(pub.categoryName).toBe("Boiler Safety");
    expect(pub.isUnreviewed).toBe(false);
  });

  it("flags unreviewed questions", () => {
    expect(
      toPublicQuestion(makeQuestion(1, { status: "NEEDS_REVIEW" }), categories).isUnreviewed,
    ).toBe(true);
  });
});

describe("scoreQuiz", () => {
  const questions = tenVerified();
  const allRight = Object.fromEntries(questions.map((q) => [q.key, 1]));
  const withoutFirst = (answers: Record<string, number>) => {
    const copy = { ...answers };
    delete copy[questions[0].key];
    return copy;
  };

  it("scores correct and incorrect answers", () => {
    const answers = { ...allRight, [questions[0].key]: 0, [questions[1].key]: 2 };
    const score = scoreQuiz(questions, answers, categories);
    expect(score.correctCount).toBe(8);
    expect(score.totalCount).toBe(10);
    const first = score.results.find((r) => r.key === questions[0].key)!;
    expect(first).toMatchObject({ isCorrect: false, selectedIndex: 0, correctIndex: 1 });
    expect(first.sources[0].label).toContain("N.J.A.C. 12:90");
  });

  it("does not expose internal source notes", () => {
    const score = scoreQuiz(questions, allRight, categories);
    expect(JSON.stringify(score)).not.toContain("internal reviewer note");
  });

  it("rejects a missing answer", () => {
    const nine = withoutFirst(allRight);
    expect(() => scoreQuiz(questions, nine, categories)).toThrow(QuizAnswerError);
  });

  it("rejects a question that is not in the eligible set", () => {
    const nine = withoutFirst(allRight);
    expect(() => scoreQuiz(questions, { ...nine, "LP-SAF-9999": 0 }, categories)).toThrow(
      QuizAnswerError,
    );
  });

  it("rejects an out-of-range or non-integer option", () => {
    expect(() => scoreQuiz(questions, { ...allRight, [questions[0].key]: 7 }, categories)).toThrow(
      QuizAnswerError,
    );
    expect(() =>
      scoreQuiz(questions, { ...allRight, [questions[0].key]: 0.5 }, categories),
    ).toThrow(QuizAnswerError);
  });
});

describe("loadQuestionBank", () => {
  it("skips invalid files and templates", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "qb-"));
    const valid = {
      ...makeQuestion(1),
      license: "NJ_BLACK_SEAL_LP",
      version: 1,
      aiAssisted: false,
      author: "t",
      reviewer: "t",
      reviewedAt: "2026-12-08",
    };
    writeFileSync(path.join(dir, "LP-SAF-0001.json"), JSON.stringify(valid));
    writeFileSync(
      path.join(dir, "LP-SAF-0002.json"),
      JSON.stringify({ ...valid, key: "LP-SAF-0002", options: [] }),
    );
    writeFileSync(
      path.join(dir, "_TEMPLATE.json"),
      JSON.stringify({ ...valid, key: "LP-SAF-0003" }),
    );
    writeFileSync(path.join(dir, "broken.json"), "{not json");
    const loaded = loadQuestionBank(dir, categories);
    expect(loaded.map((q) => q.key)).toEqual(["LP-SAF-0001"]);
  });

  it("loads the 10 M1 drafts from the repository, all unreviewed free samples", () => {
    const bank = loadQuestionBank(questionBankDir({}), categories);
    expect(bank).toHaveLength(10);
    expect(bank.every((q) => q.status === "NEEDS_REVIEW" && q.isFreeSample)).toBe(true);
    // So production (no unreviewed questions) has no quiz yet:
    expect(selectFreeQuiz(bank, false)).toEqual([]);
    expect(selectFreeQuiz(bank, true)).toHaveLength(QUIZ_SIZE);
  });

  it("has a distinct correct-answer position spread across the drafts", () => {
    const bank = loadQuestionBank(questionBankDir({}), categories);
    const positions = new Set(bank.map((q) => q.options.findIndex((o) => o.correct)));
    expect(positions.size).toBeGreaterThanOrEqual(3);
  });
});
