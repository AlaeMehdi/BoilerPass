import { Ajv2020 } from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import questionSchema from "../../../../content/question-bank/question.schema.json";

/**
 * Validation for question files in `content/question-bank/` (see content/content-verification.md).
 * The JSON Schema covers shape and the "exactly one correct option" / "VERIFIED needs source + reviewer" rules;
 * this module adds the cross-file checks a schema can't express.
 */

export type CategoryRef = { code: string; slug: string };

export type QuestionFileInput = {
  fileName: string;
  data: unknown;
  categories: CategoryRef[];
};

const REVIEWED_STATUSES = new Set(["VERIFIED", "PUBLISHED"]);

const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false });
addFormats(ajv);
const validateSchema = ajv.compile(questionSchema);

export function isTemplateFile(fileName: string): boolean {
  return fileName.startsWith("_");
}

export function validateQuestionFile({ fileName, data, categories }: QuestionFileInput): string[] {
  const errors: string[] = [];

  if (!validateSchema(data)) {
    for (const e of validateSchema.errors ?? []) {
      errors.push(`schema: ${e.instancePath || "(root)"} ${e.message ?? "is invalid"}`);
    }
    return errors;
  }

  const q = data as {
    key: string;
    category: string;
    status: string;
    [field: string]: unknown;
  };

  const category = categories.find((c) => c.slug === q.category);
  if (!category) {
    errors.push(`category "${q.category}" is not in content/categories/categories.json`);
  } else {
    const keyCode = q.key.split("-")[1];
    if (keyCode !== category.code) {
      errors.push(
        `key "${q.key}" uses category code "${keyCode}" but category "${q.category}" has code "${category.code}"`,
      );
    }
  }

  if (!isTemplateFile(fileName) && fileName !== `${q.key}.json`) {
    errors.push(`file name "${fileName}" must match key ("${q.key}.json")`);
  }

  if (REVIEWED_STATUSES.has(q.status) && JSON.stringify(data).includes("TODO")) {
    errors.push(`status ${q.status} but the question still contains "TODO"`);
  }

  return errors;
}
