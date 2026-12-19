import { parse as parseYaml, stringify as stringifyYaml } from "yaml";
import { z } from "zod";
import { CritiquePostureModeSchema } from "../posture/critique-posture.js";

export const InvariantCategorySchema = z.enum([
  "auth",
  "money_math",
  "concurrency",
  "api_contract",
  "test_integrity",
  "bloat",
]);
export type InvariantCategory = z.infer<typeof InvariantCategorySchema>;

export const InvariantSeveritySchema = z.enum(["block", "warn"]);
export type InvariantSeverity = z.infer<typeof InvariantSeveritySchema>;

export const InvariantRuleSchema = z.object({
  id: z
    .string()
    .trim()
    .regex(/^INV-\d{3}$/, "Invariant ID must match INV-NNN (e.g. INV-001)."),
  category: InvariantCategorySchema,
  severity: InvariantSeveritySchema,
  paths: z.array(z.string().trim().min(1)).min(1).default(["**"]),
  rule: z
    .string()
    .trim()
    .min(10, "Invariant rule must be at least 10 characters.")
    .max(280, "Invariant rule must be 280 characters or fewer."),
  forbid_patterns: z
    .array(z.string().min(1).max(160, "forbid_patterns regex must be 160 characters or fewer."))
    .max(12)
    .optional(),
  require_negative_test: z.boolean().default(false),
  rationale: z.string().trim().max(240).optional(),
});
export type InvariantRule = z.infer<typeof InvariantRuleSchema>;

export const InvariantsFileSchema = z.object({
  version: z.literal(1),
  project: z.string().trim().min(1).max(80),
  posture: CritiquePostureModeSchema.default("adversarial"),
  max_pr_findings: z.number().int().min(1).max(5).default(3),
  invariants: z.array(InvariantRuleSchema).max(50),
});
export type InvariantsFile = z.infer<typeof InvariantsFileSchema>;

const MAX_FORBID_PATTERN_LENGTH = 160;
const BACKREFERENCE_RX = /(^|[^\\])\\[1-9]/;
const LOOKAROUND_RX = /\(\?[=!<]/;
const CONSECUTIVE_UNBOUNDED_RX = /\.\*\.\*|\.\+\.\+|\\s\*\\s\*|\\s\+\\s\+/;

export function assertSafeForbidPattern(ruleId: string, pattern: string): void {
  if (pattern.length > MAX_FORBID_PATTERN_LENGTH) {
    throw new Error(
      `Unsafe regex in ${ruleId} forbid_patterns: exceeds ${MAX_FORBID_PATTERN_LENGTH} character limit.`
    );
  }
  if (BACKREFERENCE_RX.test(pattern)) {
    throw new Error(
      `Unsafe regex in ${ruleId} forbid_patterns (${JSON.stringify(pattern)}): backreferences are disallowed to prevent catastrophic backtracking (ReDoS).`
    );
  }
  if (LOOKAROUND_RX.test(pattern)) {
    throw new Error(
      `Unsafe regex in ${ruleId} forbid_patterns (${JSON.stringify(pattern)}): lookarounds are disallowed to prevent catastrophic backtracking (ReDoS).`
    );
  }
  if (CONSECUTIVE_UNBOUNDED_RX.test(pattern)) {
    throw new Error(
      `Unsafe regex in ${ruleId} forbid_patterns (${JSON.stringify(pattern)}): consecutive unbounded quantifiers risk catastrophic backtracking (ReDoS).`
    );
  }

  const stack: Array<{ hasQuantifier: boolean; hasAlternation: boolean }> = [];
  let inCharClass = false;
  let charClassStart = -1;

  for (let i = 0; i < pattern.length; i += 1) {
    const ch = pattern[i]!;
    if (ch === "\\") {
      i += 1;
      continue;
    }
    if (inCharClass) {
      if (ch === "]" && i > charClassStart + 1) {
        inCharClass = false;
        charClassStart = -1;
      }
      continue;
    }
    if (ch === "[") {
      inCharClass = true;
      charClassStart = i;
      continue;
    }
    if (ch === "(") {
      stack.push({ hasQuantifier: false, hasAlternation: false });
      continue;
    }
    if (ch === ")") {
      const group = stack.pop();
      const next = pattern[i + 1];
      if (group && (next === "+" || next === "*" || next === "{")) {
        if (group.hasQuantifier || group.hasAlternation) {
          throw new Error(
            `Unsafe regex in ${ruleId} forbid_patterns (${JSON.stringify(pattern)}): nested quantifier or quantified alternation risks catastrophic backtracking (ReDoS).`
          );
        }
      }
      if (group && group.hasQuantifier && stack.length > 0) {
        stack[stack.length - 1]!.hasQuantifier = true;
      }
      continue;
    }
    if (ch === "|") {
      if (stack.length > 0) {
        stack[stack.length - 1]!.hasAlternation = true;
      }
      continue;
    }
    if (ch === "+" || ch === "*" || ch === "{") {
      for (const frame of stack) {
        frame.hasQuantifier = true;
      }
    }
  }

  try {
    new RegExp(pattern);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(
      `Invalid regex in ${ruleId} forbid_patterns (${JSON.stringify(pattern)}): ${msg}`
    );
  }
}

function assertValidForbidPatterns(file: InvariantsFile): void {
  for (const inv of file.invariants) {
    for (const pattern of inv.forbid_patterns ?? []) {
      assertSafeForbidPattern(inv.id, pattern);
    }
  }
}

export function parseInvariantsYaml(rawYaml: string): InvariantsFile {
  const parsedRaw = parseYaml(rawYaml.replace(/^\uFEFF/, "")) as unknown;
  const result = InvariantsFileSchema.parse(parsedRaw);
  assertValidForbidPatterns(result);
  return result;
}

export function serializeInvariantsYaml(file: InvariantsFile): string {
  const validated = InvariantsFileSchema.parse(file);
  assertValidForbidPatterns(validated);
  return stringifyYaml(validated, { lineWidth: 110 });
}

function normalizePosixPath(raw: string): string {
  return raw
    .trim()
    .replace(/\\/g, "/")
    .replace(/^[ab]\//, "")
    .replace(/^\.\//, "")
    .replace(/^\/+/, "");
}

function globToRegExp(glob: string): RegExp {
  const norm = normalizePosixPath(glob);
  if (norm === "**" || norm === "**/*") {
    return /^.+$/;
  }
  let rx = "^";
  for (let i = 0; i < norm.length; i += 1) {
    const ch = norm[i]!;
    const next = norm[i + 1];
    const next2 = norm[i + 2];
    if (ch === "*" && next === "*" && next2 === "/") {
      rx += "(?:.+/)?";
      i += 2;
    } else if (ch === "*" && next === "*") {
      rx += ".*";
      i += 1;
    } else if (ch === "*") {
      rx += "[^/]*";
    } else if (ch === "?") {
      rx += "[^/]";
    } else if (/[.+^${}()|[\]\\]/.test(ch)) {
      rx += `\\${ch}`;
    } else {
      rx += ch;
    }
  }
  rx += "$";
  return new RegExp(rx);
}

export function matchGlobPath(filePath: string, glob: string): boolean {
  const normFile = normalizePosixPath(filePath);
  if (!normFile) return false;
  return globToRegExp(glob).test(normFile);
}

export function matchInvariantsForFiles(
  file: InvariantsFile,
  filePaths: string[]
): InvariantRule[] {
  const normalizedFiles = filePaths.map(normalizePosixPath).filter(Boolean);
  if (normalizedFiles.length === 0) return [];
  return file.invariants.filter((rule) =>
    normalizedFiles.some((fp) => rule.paths.some((glob) => matchGlobPath(fp, glob)))
  );
}

export function appendOrUpdateInvariant(
  file: InvariantsFile,
  rule: InvariantRule
): InvariantsFile {
  const validatedRule = InvariantRuleSchema.parse(rule);
  for (const pattern of validatedRule.forbid_patterns ?? []) {
    assertSafeForbidPattern(validatedRule.id, pattern);
  }
  const idx = file.invariants.findIndex((existing) => existing.id === validatedRule.id);
  const nextInvariants =
    idx >= 0
      ? file.invariants.map((existing, i) => (i === idx ? validatedRule : existing))
      : [...file.invariants, validatedRule];
  return InvariantsFileSchema.parse({
    ...file,
    invariants: nextInvariants,
  });
}
