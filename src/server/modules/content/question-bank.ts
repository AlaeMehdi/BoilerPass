import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { isTemplateFile, validateQuestionFile, type CategoryRef } from "./question-files";
import { sourceLabel } from "./source-labels";

/**
 * Reads question files from the repository's question bank (until the database-backed bank exists in M3),
 * selects questions for the free sample quiz, strips answer keys for the browser and scores answers.
 */

/** Environment variables (process.env in the app; plain objects in tests). */
export type Env = Record<string, string | undefined>;

export type QuestionStatus = "DRAFT" | "NEEDS_REVIEW" | "VERIFIED" | "PUBLISHED" | "ARCHIVED";

export type Question = {
  key: string;
  category: string;
  difficulty: "easy" | "medium" | "hard";
  status: QuestionStatus;
  isFreeSample?: boolean;
  stem: string;
  options: { text: string; correct: boolean; rationale?: string }[];
  explanation: string;
  sources: { ref: string; locator: string; note?: string }[];
};

/** What the browser receives before answering: no correct flags, rationales, explanations or sources. */
export type PublicQuestion = {
  key: string;
  categoryName: string;
  difficulty: Question["difficulty"];
  stem: string;
  options: string[];
  isUnreviewed: boolean;
};

export type QuestionResult = {
  key: string;
  categoryName: string;
  stem: string;
  options: { text: string; rationale?: string }[];
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
  sources: { label: string; locator: string }[];
  isUnreviewed: boolean;
};

export type QuizScore = { correctCount: number; totalCount: number; results: QuestionResult[] };

export const QUIZ_SIZE = 10;
const REVIEWED: ReadonlySet<QuestionStatus> = new Set(["VERIFIED", "PUBLISHED"]);

export function repoRoot(): string {
  return process.cwd();
}

export function questionBankDir(env: Env = process.env): string {
  return env.QUESTION_BANK_DIR
    ? path.resolve(repoRoot(), env.QUESTION_BANK_DIR)
    : path.join(repoRoot(), "content", "question-bank");
}

export function loadCategories(): (CategoryRef & { name: string })[] {
  const file = path.join(repoRoot(), "content", "categories", "categories.json");
  return JSON.parse(readFileSync(file, "utf8")).categories;
}

/**
 * Loads every valid question file in `dir`. Invalid files are skipped and logged, never served.
 * Templates (files starting with "_") are ignored.
 */
export function loadQuestionBank(
  dir: string,
  categories: CategoryRef[] = loadCategories(),
): Question[] {
  const questions: Question[] = [];
  for (const fileName of readdirSync(dir)) {
    if (!fileName.endsWith(".json") || fileName === "question.schema.json") continue;
    if (isTemplateFile(fileName)) continue;
    try {
      const data = JSON.parse(readFileSync(path.join(dir, fileName), "utf8"));
      const errors = validateQuestionFile({ fileName, data, categories });
      if (errors.length) {
        console.error(`[question-bank] skipping invalid ${fileName}: ${errors.join("; ")}`);
        continue;
      }
      questions.push(data as Question);
    } catch (e) {
      console.error(`[question-bank] skipping unreadable ${fileName}: ${(e as Error).message}`);
    }
  }
  return questions.sort((a, b) => a.key.localeCompare(b.key));
}

/**
 * Unreviewed (NEEDS_REVIEW) questions may be shown only in local development, when explicitly enabled.
 * Production never shows them, whatever the flag says.
 */
export function unreviewedAllowed(env: Env = process.env): boolean {
  return env.NODE_ENV !== "production" && env.SHOW_UNREVIEWED_QUESTIONS === "true";
}

export function isEligibleForFreeQuiz(q: Question, includeUnreviewed: boolean): boolean {
  if (!q.isFreeSample) return false;
  if (REVIEWED.has(q.status)) return true;
  return includeUnreviewed && q.status === "NEEDS_REVIEW";
}

/** Picks QUIZ_SIZE eligible questions in random order, or none if there aren't enough. */
export function selectFreeQuiz(
  questions: Question[],
  includeUnreviewed: boolean,
  random: () => number = Math.random,
): Question[] {
  const eligible = questions.filter((q) => isEligibleForFreeQuiz(q, includeUnreviewed));
  if (eligible.length < QUIZ_SIZE) return [];
  const shuffled = [...eligible];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, QUIZ_SIZE);
}

function categoryName(slug: string, categories: { slug: string; name: string }[]): string {
  return categories.find((c) => c.slug === slug)?.name ?? slug;
}

export function toPublicQuestion(
  q: Question,
  categories: { slug: string; name: string }[],
): PublicQuestion {
  return {
    key: q.key,
    categoryName: categoryName(q.category, categories),
    difficulty: q.difficulty,
    stem: q.stem,
    options: q.options.map((o) => o.text),
    isUnreviewed: !REVIEWED.has(q.status),
  };
}

export class QuizAnswerError extends Error {}

/**
 * Scores a submitted quiz. `answers` maps question key → selected option index.
 * Every answered key must be an eligible question, and every quiz question must be answered.
 */
export function scoreQuiz(
  eligible: Question[],
  answers: Record<string, number>,
  categories: { slug: string; name: string }[],
): QuizScore {
  const keys = Object.keys(answers);
  if (keys.length !== QUIZ_SIZE) {
    throw new QuizAnswerError(`Expected ${QUIZ_SIZE} answers, got ${keys.length}`);
  }
  const byKey = new Map(eligible.map((q) => [q.key, q]));
  const results: QuestionResult[] = keys.map((key) => {
    const q = byKey.get(key);
    if (!q) throw new QuizAnswerError(`Unknown question ${key}`);
    const selectedIndex = answers[key];
    if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex >= q.options.length) {
      throw new QuizAnswerError(`Invalid answer for ${key}`);
    }
    const correctIndex = q.options.findIndex((o) => o.correct);
    return {
      key,
      categoryName: categoryName(q.category, categories),
      stem: q.stem,
      options: q.options.map(({ text, rationale }) => ({ text, rationale })),
      selectedIndex,
      correctIndex,
      isCorrect: selectedIndex === correctIndex,
      explanation: q.explanation,
      sources: q.sources.map((s) => ({ label: sourceLabel(s.ref), locator: s.locator })),
      isUnreviewed: !REVIEWED.has(q.status),
    };
  });
  return {
    correctCount: results.filter((r) => r.isCorrect).length,
    totalCount: results.length,
    results,
  };
}
