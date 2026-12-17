import { z } from "zod";

export const CritiquePostureModeSchema = z.enum(["adversarial", "standard"]);
export type CritiquePostureMode = z.infer<typeof CritiquePostureModeSchema>;

export const DEFAULT_CRITIQUE_POSTURE: CritiquePostureMode = "adversarial";
export const CRITIQUE_CUSTOM_RULES_MAX_CHARS = 500;
export const CRITIQUE_DIRECTIVE_MAX_WORDS = 145;

export const CLAUDE_POSTURE_START_MARKER = "<!-- specprism:critique-posture:start -->";
export const CLAUDE_POSTURE_END_MARKER = "<!-- specprism:critique-posture:end -->";

const ADVERSARIAL_BASE_DIRECTIVE =
  '[Critique Posture: ADVERSARIAL PEER] Zero validation or cheerleading (never say "Great idea" or "Makes sense"). Hold technical ground unless given new facts, code, or math. Challenge unit economics, latency, operational overhead, concurrency races, and failure modes with concrete evidence. Pitch one simpler or higher-leverage alternative whenever cutting scope beats adding code.';

const STANDARD_BASE_DIRECTIVE =
  "[Critique Posture: STANDARD COLLABORATIVE] Use constructive, open-ended phrasing suited for early brainstorming while surfacing concrete scope risks, edge cases, and testability trade-offs concisely.";

export function normalizeCritiquePostureMode(value: unknown): CritiquePostureMode {
  return value === "standard" ? "standard" : "adversarial";
}

export function sanitizeCritiqueCustomRules(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .replace(/\r\n/g, "\n")
    .trim()
    .slice(0, CRITIQUE_CUSTOM_RULES_MAX_CHARS)
    .trim();
}

export function countDirectiveWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export interface CritiquePostureOptions {
  mode?: CritiquePostureMode | string | null;
  customRules?: string | null;
}

export interface CritiquePostureMetadata {
  mode: CritiquePostureMode;
  directive: string;
  customRules?: string;
  wordCount: number;
}

export function buildCritiquePostureDirective(input: CritiquePostureOptions = {}): string {
  const mode = normalizeCritiquePostureMode(input.mode);
  const base = mode === "standard" ? STANDARD_BASE_DIRECTIVE : ADVERSARIAL_BASE_DIRECTIVE;
  const cleanCustom = sanitizeCritiqueCustomRules(input.customRules).replace(/\s+/g, " ");
  if (!cleanCustom) {
    return base;
  }

  const baseWords = countDirectiveWords(base);
  const prefix = "Team constraints:";
  const prefixWords = 2;
  const maxCustomWords = Math.max(10, CRITIQUE_DIRECTIVE_MAX_WORDS - baseWords - prefixWords);
  const customTokens = cleanCustom.split(/\s+/).filter(Boolean);
  const clampedCustom =
    customTokens.length > maxCustomWords
      ? `${customTokens.slice(0, maxCustomWords).join(" ")}...`
      : customTokens.join(" ");

  return `${base} ${prefix} ${clampedCustom}`;
}

export function buildCritiquePostureMetadata(
  input: CritiquePostureOptions = {}
): CritiquePostureMetadata {
  const mode = normalizeCritiquePostureMode(input.mode);
  const customRules = sanitizeCritiqueCustomRules(input.customRules);
  const directive = buildCritiquePostureDirective({ mode, customRules });
  return {
    mode,
    directive,
    ...(customRules ? { customRules } : {}),
    wordCount: countDirectiveWords(directive),
  };
}

function renderSharedRuleBodyLines(input: CritiquePostureOptions = {}): string[] {
  const mode = normalizeCritiquePostureMode(input.mode);
  const customRules = sanitizeCritiqueCustomRules(input.customRules);

  const lines: string[] =
    mode === "standard"
      ? [
          `# SpecPrism Collaboration Posture (\`standard\`)`,
          "",
          buildCritiquePostureDirective({ mode }),
          "",
          "- Keep early brainstorming constructive while still naming concrete failure modes, test boundaries, and simpler scope cuts before writing application code.",
        ]
      : [
          `# SpecPrism Adversarial Collaboration & Anti-Sycophancy Rules (\`adversarial\`)`,
          "",
          "Act as a direct, peer-level engineering colleague — never a sycophant (`ADVERSARIAL PEER`).",
          "",
          '- **No validation or cheerleading:** Never praise ideas, validate feelings, or pad responses with agreement ("Great idea", "You\'re right", "Makes sense").',
          "- **Hold your ground:** Do not fold or reverse a sound technical position merely because of pushback. Change your conclusion only when new facts, constraints, code, or math are introduced — and name the specific input that changed it.",
          "- **Challenge weak design choices with evidence:** Explicitly challenge unit economics, latency, operational overhead, concurrency races, and failure modes using concrete code, counterexamples, or quantitative bounds.",
          "- **Pitch simpler alternatives:** Whenever cutting scope or using existing primitives beats adding new moving parts, pitch one simpler or higher-leverage alternative upfront.",
          "- **Skip the fluff:** Lead directly with the objection, trade-off, or diff.",
        ];

  if (customRules) {
    lines.push("", "## Team-Specific Critique Constraints", customRules);
  }

  return lines;
}

export function renderAntigravityColleagueRuleMarkdown(
  input: CritiquePostureOptions = {}
): string {
  return ["---", "trigger: always_on", "---", "", ...renderSharedRuleBodyLines(input), ""].join(
    "\n"
  );
}

export function renderPluginAgentsRuleMarkdown(input: CritiquePostureOptions = {}): string {
  return [...renderSharedRuleBodyLines(input), ""].join("\n");
}

export function renderClaudeCritiqueRuleMarkdown(input: CritiquePostureOptions = {}): string {
  return [
    CLAUDE_POSTURE_START_MARKER,
    ...renderSharedRuleBodyLines(input),
    CLAUDE_POSTURE_END_MARKER,
    "",
  ].join("\n");
}

export function upsertClaudeMdCritiquePosture(
  existingContent: string | null | undefined,
  input: CritiquePostureOptions = {}
): string {
  const block = renderClaudeCritiqueRuleMarkdown(input).trimEnd();
  const current = (existingContent ?? "").replace(/\r\n/g, "\n");
  if (!current.trim()) {
    return `${block}\n`;
  }

  const startIdx = current.indexOf(CLAUDE_POSTURE_START_MARKER);
  const endIdx = current.indexOf(CLAUDE_POSTURE_END_MARKER);
  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    const before = current.slice(0, startIdx).trimEnd();
    const after = current.slice(endIdx + CLAUDE_POSTURE_END_MARKER.length).trimStart();
    const segments = [before, block, after].filter(Boolean);
    return `${segments.join("\n\n")}\n`;
  }

  return `${current.trimEnd()}\n\n${block}\n`;
}

export function renderCursorCritiqueRuleMarkdown(
  input: CritiquePostureOptions & { mdcFrontmatter?: boolean } = {}
): string {
  const body = renderSharedRuleBodyLines(input);
  if (input.mdcFrontmatter) {
    return [
      "---",
      "description: SpecPrism Adversarial Collaboration & Anti-Sycophancy Critique Posture",
      "globs: **/*",
      "alwaysApply: true",
      "---",
      "",
      ...body,
      "",
    ].join("\n");
  }
  return [...body, ""].join("\n");
}
