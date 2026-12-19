import { z } from "zod";
import type { LlmProviderClient } from "../llm/provider-router.js";
import {
  buildCritiquePostureDirective,
  type CritiquePostureMode,
} from "../posture/critique-posture.js";
import type { RepoSurfaceContext } from "../schemas/index.js";
import {
  InvariantRuleSchema,
  type InvariantsFile,
} from "./invariants-schema.js";

export const RefractForkSchema = z.object({
  tier: z.enum(["minimal", "balanced", "scale"]),
  label: z.string().min(1),
  summary: z.string().min(1),
  estimatedFiles: z.number().int().positive(),
  monthlyInfraCostUsd: z.number().min(0),
  externalDepsAdded: z.array(z.string()),
  firstFailureMode: z.string().min(1),
  recommended: z.boolean(),
});
export type RefractFork = z.infer<typeof RefractForkSchema>;

export const RefractScopeCutSchema = z.object({
  cut: z.string().min(1),
  why: z.string().min(1),
});
export type RefractScopeCut = z.infer<typeof RefractScopeCutSchema>;

export const RefractionResultSchema = z.object({
  projectName: z.string().trim().min(1).max(80),
  problemStatement: z.string().min(1),
  forks: z.array(RefractForkSchema).length(3),
  scopeCuts: z.array(RefractScopeCutSchema).min(3).max(6),
  starterInvariants: z.array(InvariantRuleSchema).min(5).max(10),
});
export type RefractionResult = z.infer<typeof RefractionResultSchema>;

export interface RefractIdeaInput {
  ideaPrompt: string;
  projectName?: string;
  repoSurface?: RepoSurfaceContext;
  existingInvariants?: InvariantsFile;
  llm?: LlmProviderClient;
  posture?: CritiquePostureMode;
}

function slugProjectName(raw: string): string {
  return (
    raw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "specprism-project"
  );
}

function buildDeterministicRefraction(input: RefractIdeaInput): RefractionResult {
  const prompt = input.ideaPrompt.trim();
  const projectName = slugProjectName(input.projectName ?? prompt.split(/\s+/).slice(0, 4).join(" "));
  const isTrading = /\b(?:kalshi|perps?|margin|order|fill|funding|liquidation|trading|exchange)\b/i.test(
    prompt
  );

  const starterInvariants = isTrading
    ? [
        {
          id: "INV-001",
          category: "api_contract" as const,
          severity: "block" as const,
          paths: ["**/kalshi/**", "**/margin/**", "**/execution/**"],
          rule: "Isolate margin/perps API adapters from unrelated spot or event-contract schemas.",
          require_negative_test: false,
          rationale: "Schema bleed between API namespaces causes silent field mismatches.",
        },
        {
          id: "INV-002",
          category: "money_math" as const,
          severity: "block" as const,
          paths: ["**/execution/**", "**/orders/**"],
          rule: "Never treat HTTP 200 OK on an order ack as filled; require filled_quantity > 0.",
          require_negative_test: true,
          rationale: "IOC orders return 200 OK even when zero contracts fill.",
        },
        {
          id: "INV-003",
          category: "money_math" as const,
          severity: "block" as const,
          paths: ["**/risk/**", "**/sizing/**"],
          rule: "Compute sizing from settled_funds/available margin using integer minor units, never float.",
          require_negative_test: true,
          rationale: "Nominal balance and IEEE-754 float math drift on fees and leverage.",
        },
        {
          id: "INV-004",
          category: "concurrency" as const,
          severity: "block" as const,
          paths: ["**/ws/**", "**/execution/**"],
          rule: "Halt new entries on WebSocket disconnect or HTTP 429 until a full REST snapshot resync completes.",
          require_negative_test: true,
        },
        {
          id: "INV-005",
          category: "auth" as const,
          severity: "block" as const,
          paths: ["**/config/**", "**/execution/**"],
          rule: "Default to sandbox/demo endpoints; require explicit live flag plus hard notional cap and kill switch.",
          require_negative_test: true,
        },
        {
          id: "INV-006",
          category: "test_integrity" as const,
          severity: "block" as const,
          paths: ["**/*.test.*", "**/*.spec.*"],
          rule: "Tests for sizing, margin math, and fill reconciliation must not mock the module under test.",
          require_negative_test: false,
        },
      ]
    : [
        {
          id: "INV-001",
          category: "auth" as const,
          severity: "block" as const,
          paths: ["**/api/**", "**/routes/**", "**/server/**"],
          rule: "Reject unauthenticated requests with HTTP 401 before executing any state mutation.",
          require_negative_test: true,
        },
        {
          id: "INV-002",
          category: "api_contract" as const,
          severity: "block" as const,
          paths: ["**/api/**", "**/routes/**"],
          rule: "Validate all external request payloads with strict schemas and reject malformed inputs with 4xx.",
          require_negative_test: true,
        },
        {
          id: "INV-003",
          category: "concurrency" as const,
          severity: "block" as const,
          paths: ["**/services/**", "**/jobs/**", "**/api/**"],
          rule: "Guard retried mutations with deterministic idempotency keys or atomic database transactions.",
          require_negative_test: true,
        },
        {
          id: "INV-004",
          category: "bloat" as const,
          severity: "warn" as const,
          paths: ["**"],
          rule: "Do not introduce new infrastructure dependencies (queues, caches, services) without proving single-process limits.",
          require_negative_test: false,
        },
        {
          id: "INV-005",
          category: "test_integrity" as const,
          severity: "block" as const,
          paths: ["**/*.test.*", "**/*.spec.*"],
          rule: "Never mock the core domain module under test or delete failing negative assertions to turn CI green.",
          require_negative_test: false,
        },
      ];

  return RefractionResultSchema.parse({
    projectName,
    problemStatement: prompt.replace(/\s+/g, " ").slice(0, 220),
    forks: [
      {
        tier: "minimal",
        label: "Single-Process Core + Thin Surface (Recommended v1)",
        summary:
          "One cohesive module and single database/ledger with deterministic invariants and zero extra infra.",
        estimatedFiles: isTrading ? 14 : 10,
        monthlyInfraCostUsd: 0,
        externalDepsAdded: [],
        firstFailureMode:
          isTrading
            ? "Single-process WS drop pauses updates until REST snapshot resync finishes."
            : "Single-instance concurrency bottleneck above ~100 concurrent writes/sec.",
        recommended: true,
      },
      {
        tier: "balanced",
        label: "Dedicated Worker + Interactive Web UI",
        summary:
          "Split background execution/jobs from the web surface while keeping one shared Postgres database.",
        estimatedFiles: isTrading ? 40 : 28,
        monthlyInfraCostUsd: 25,
        externalDepsAdded: ["background worker process"],
        firstFailureMode:
          "UI state desyncs from background execution during retries or reconnect bursts.",
        recommended: false,
      },
      {
        tier: "scale",
        label: "Multi-Service Distributed Architecture",
        summary:
          "Separate queue, cache, gateway, and microservice adapters upfront before demand is proven.",
        estimatedFiles: 120,
        monthlyInfraCostUsd: 150,
        externalDepsAdded: ["redis", "message broker", "multi-service gateway"],
        firstFailureMode:
          "Distributed state drift, high ops overhead, and premature complexity before first users.",
        recommended: false,
      },
    ],
    scopeCuts: isTrading
      ? [
          { cut: "FIX 5.0 SP2 gateway", why: "REST + WebSocket covers v1 validation without institutional ops." },
          { cut: "Multi-user custody & accounts", why: "Single-operator sandbox first prevents regulatory & auth blast radius." },
          { cut: "Periodic LLM market-sentiment loops", why: "Deterministic math only on the hot path; avoids API burn." },
          { cut: "Live production keys before sandbox gate", why: "All invariants must pass in demo sandbox first." },
        ]
      : [
          { cut: "Microservices & message queues", why: "One process + one database handles early traffic cleanly." },
          { cut: "Custom admin back-office UI", why: "CLI/SQL scripts suffice until support volume justifies UI." },
          { cut: "Multi-provider plugin abstractions", why: "Build for the single real integration first." },
        ],
    starterInvariants,
  });
}

export async function refractIdeaToInvariants(
  input: RefractIdeaInput
): Promise<RefractionResult> {
  if (!input.llm) {
    return buildDeterministicRefraction(input);
  }

  const posture = input.posture ?? input.existingInvariants?.posture ?? "adversarial";
  const directive = buildCritiquePostureDirective({ mode: posture });

  const systemPrompt = [
    directive,
    "",
    "You are SpecPrism Refract — turn a rough idea into concrete architectural forks, explicit v1 scope cuts, and enforceable INV-* invariants.",
    "Return EXACTLY 3 forks ordered as minimal, balanced, scale.",
    "Return 3 to 6 concrete scopeCuts explaining what NOT to build yet.",
    "Return 5 to 10 crisp INV-NNN invariants (each rule 10..280 chars).",
  ].join("\n");

  const repoSummary = input.repoSurface
    ? `Repo surface: ${input.repoSurface.codeFileCount} files, frameworks=${input.repoSurface.frameworks.join(",")}, orms=${input.repoSurface.orms.join(",")}, testRunners=${input.repoSurface.testRunners.join(",")}`
    : "Repo surface: greenfield / not provided";

  const existingSummary = input.existingInvariants
    ? input.existingInvariants.invariants.map((r) => `- ${r.id}: ${r.rule}`).join("\n")
    : "(none)";

  const userPrompt = [
    `PROJECT: ${input.projectName ?? "auto-derive"}`,
    `IDEA: ${input.ideaPrompt}`,
    repoSummary,
    "EXISTING INVARIANTS:",
    existingSummary,
  ].join("\n");

  return input.llm.generateStructured({
    schemaName: "SpecPrismRefractionResult",
    schema: RefractionResultSchema,
    systemPrompt,
    userPrompt,
    jsonStructureHint:
      '{ "projectName": "slug", "problemStatement": "...", "forks": [{ "tier": "minimal", "label": "...", "summary": "...", "estimatedFiles": 12, "monthlyInfraCostUsd": 0, "externalDepsAdded": [], "firstFailureMode": "...", "recommended": true }, { "tier": "balanced", ... }, { "tier": "scale", ... }], "scopeCuts": [{ "cut": "...", "why": "..." }], "starterInvariants": [{ "id": "INV-001", "category": "auth|money_math|concurrency|api_contract|test_integrity|bloat", "severity": "block|warn", "paths": ["src/**"], "rule": "...", "require_negative_test": true }] }',
    temperature: 0.2,
  });
}
