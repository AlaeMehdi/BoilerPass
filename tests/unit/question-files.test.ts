import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { validateQuestionFile } from "@/server/modules/content/question-files";

const categories = [
  { code: "SAF", slug: "boiler-safety" },
  { code: "CTL", slug: "controls-and-instruments" },
];

function draft(overrides: Record<string, unknown> = {}) {
  return {
    key: "LP-SAF-0001",
    license: "NJ_BLACK_SEAL_LP",
    category: "boiler-safety",
    difficulty: "easy",
    status: "DRAFT",
    version: 1,
    aiAssisted: false,
    stem: "Which statement about this device is correct?",
    options: [
      { text: "Option A", correct: false },
      { text: "Option B", correct: true },
      { text: "Option C", correct: false },
      { text: "Option D", correct: false },
    ],
    explanation: "Option B is correct because of the cited reference.",
    sources: [],
    author: "test-author",
    ...overrides,
  };
}

const verified = (overrides: Record<string, unknown> = {}) =>
  draft({
    status: "VERIFIED",
    sources: [{ ref: "REF-001", locator: "12:90-8.15(d)" }],
    reviewer: "test-reviewer",
    reviewedAt: "2026-12-08",
    ...overrides,
  });

const check = (data: unknown, fileName = "LP-SAF-0001.json") =>
  validateQuestionFile({ fileName, data, categories });

describe("validateQuestionFile", () => {
  it("accepts a well-formed draft", () => {
    expect(check(draft())).toEqual([]);
  });

  it("accepts a verified question with source and reviewer", () => {
    expect(check(verified())).toEqual([]);
  });

  it("rejects zero correct options", () => {
    const options = draft().options.map((o) => ({ ...o, correct: false }));
    expect(check(draft({ options }))).not.toEqual([]);
  });

  it("rejects two correct options", () => {
    const options = draft().options.map((o, i) => ({ ...o, correct: i < 2 }));
    expect(check(draft({ options }))).not.toEqual([]);
  });

  it("rejects a verified question without a source", () => {
    expect(check(verified({ sources: [] }))).not.toEqual([]);
  });

  it("rejects a verified question without a reviewer", () => {
    const q = verified();
    delete (q as Record<string, unknown>).reviewer;
    expect(check(q)).not.toEqual([]);
  });

  it("rejects a published question that still contains TODO", () => {
    expect(check(verified({ status: "PUBLISHED", explanation: "TODO: write this later" }))).toEqual(
      ['status PUBLISHED but the question still contains "TODO"'],
    );
  });

  it("rejects another license", () => {
    expect(check(draft({ license: "NJ_BLACK_SEAL_HP" }))).not.toEqual([]);
  });

  it("rejects an unknown category", () => {
    expect(check(draft({ category: "made-up" }))).toEqual([
      'category "made-up" is not in content/categories/categories.json',
    ]);
  });

  it("rejects a key whose code doesn't match the category", () => {
    expect(check(draft({ key: "LP-CTL-0001" }), "LP-CTL-0001.json")).toEqual([
      'key "LP-CTL-0001" uses category code "CTL" but category "boiler-safety" has code "SAF"',
    ]);
  });

  it("rejects a file name that doesn't match the key", () => {
    expect(check(draft(), "something-else.json")).toEqual([
      'file name "something-else.json" must match key ("LP-SAF-0001.json")',
    ]);
  });

  it("validates the repository template file", () => {
    const root = path.resolve(import.meta.dirname, "../..");
    const template = JSON.parse(
      readFileSync(path.join(root, "content/question-bank/_TEMPLATE.example.json"), "utf8"),
    );
    const realCategories = JSON.parse(
      readFileSync(path.join(root, "content/categories/categories.json"), "utf8"),
    ).categories;
    expect(
      validateQuestionFile({
        fileName: "_TEMPLATE.example.json",
        data: template,
        categories: realCategories,
      }),
    ).toEqual([]);
  });
});
