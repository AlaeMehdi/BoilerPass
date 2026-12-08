/**
 * Validates every question file in content/question-bank/ against the schema and project rules.
 * Usage: npm run content:validate   (exit code 1 if any file is invalid)
 */
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import {
  validateQuestionFile,
  type CategoryRef,
} from "../src/server/modules/content/question-files";

const root = path.resolve(import.meta.dirname, "..");
const bankDir = path.join(root, "content", "question-bank");
const categoriesFile = path.join(root, "content", "categories", "categories.json");

const categories: CategoryRef[] = JSON.parse(readFileSync(categoriesFile, "utf8")).categories;

const files = readdirSync(bankDir).filter(
  (f) => f.endsWith(".json") && f !== "question.schema.json",
);

let failed = 0;
for (const fileName of files) {
  let data: unknown;
  try {
    data = JSON.parse(readFileSync(path.join(bankDir, fileName), "utf8"));
  } catch (e) {
    console.error(`✗ ${fileName}\n    invalid JSON: ${(e as Error).message}`);
    failed++;
    continue;
  }
  const errors = validateQuestionFile({ fileName, data, categories });
  if (errors.length) {
    failed++;
    console.error(`✗ ${fileName}\n${errors.map((e) => `    ${e}`).join("\n")}`);
  } else {
    console.log(`✓ ${fileName}`);
  }
}

console.log(`\n${files.length - failed}/${files.length} question files valid.`);
process.exit(failed ? 1 : 0);
