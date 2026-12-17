import { describe, expect, it } from "vitest";
import {
  BUILTIN_DIALECT_PROFILES,
  buildCritiquePostureDirective,
  countDirectiveWords,
  CRITIQUE_CUSTOM_RULES_MAX_CHARS,
  DEFAULT_CRITIQUE_POSTURE,
  compileAgentHandoffPrompt,
  exportSpecBundleFiles,
  type LlmProviderClient,
  renderAntigravityColleagueRuleMarkdown,
  renderCursorCritiqueRuleMarkdown,
  runStage1SocraticTriage,
  runStage2VerticalStories,
  SpecIterationDocumentSchema,
  upsertClaudeMdCritiquePosture,
} from "../index.js";

describe("Horizon 40 — Adversarial Critique Posture Core Engine, Pipeline & Exports", () => {
  it("defaults to adversarial posture and keeps directive strictly under 150 words even with worst-case 500-char custom rules", () => {
    expect(DEFAULT_CRITIQUE_POSTURE).toBe("adversarial");
    expect(CRITIQUE_CUSTOM_RULES_MAX_CHARS).toBe(500);

    const defaultDirective = buildCritiquePostureDirective();
    expect(defaultDirective).toContain("ADVERSARIAL PEER");
    expect(defaultDirective).toContain("Great idea");
    expect(defaultDirective).toContain("Makes sense");
    expect(defaultDirective).toContain("unit economics");
    expect(defaultDirective).toContain("latency");
    expect(defaultDirective).toContain("concurrency");
    expect(countDirectiveWords(defaultDirective)).toBeLessThan(150);

    // Pathological 500-char single-letter token spam ("a b c d ..." = 250 tokens if unclamped)
    const pathologicalCustom = Array.from({ length: 250 }, (_, i) => String.fromCharCode(97 + (i % 26)))
      .join(" ")
      .slice(0, 500);
    const maxAdversarial = buildCritiquePostureDirective({
      mode: "adversarial",
      customRules: pathologicalCustom,
    });
    expect(countDirectiveWords(maxAdversarial)).toBeLessThan(150);

    const standardDirective = buildCritiquePostureDirective({
      mode: "standard",
      customRules: "Keep p99 API latency <= 120ms and monthly infra <= $50.",
    });
    expect(standardDirective).toContain("STANDARD COLLABORATIVE");
    expect(standardDirective).toContain("120ms");
    expect(countDirectiveWords(standardDirective)).toBeLessThan(150);
  });

  it("injects active critique posture into Stage 1 and Stage 2 LLM system prompts", async () => {
    const capturedSystemPrompts: string[] = [];
    const mockLlm: LlmProviderClient = {
      modelId: "mock/model",
      async generateStructured(req) {
        capturedSystemPrompts.push(req.systemPrompt);
        if (req.schemaName === "Stage1SocraticTriage") {
          return req.schema.parse({
            projectTitle: "Realtime Billing Ledger",
            rawPrompt: "Build a billing ledger microservice",
            scopedVisionSummary: "Single-Node Postgres ledger for invoice charges.",
            primaryActors: ["Merchant API"],
            explicitOutOfScopeV1: ["Multi-region active-active Kafka cluster"],
            questions: [
              {
                id: "q-1",
                dimension: "actors_and_roles",
                detectedAmbiguity: "Caller scope unstated",
                question: "Who writes ledger entries?",
                options: [
                  { id: "a", label: "Authenticated API key", tradeoffNote: "Simple", recommended: true },
                  { id: "b", label: "Public webhook", tradeoffNote: "Needs HMAC", recommended: false },
                ],
              },
              {
                id: "q-2",
                dimension: "v1_out_of_scope_boundary",
                detectedAmbiguity: "Multi-currency unstated",
                question: "Support multi-currency FX?",
                options: [
                  { id: "a", label: "USD cents only in v1", tradeoffNote: "Zero FX drift", recommended: true },
                  { id: "b", label: "Multi-currency", tradeoffNote: "Adds FX tables", recommended: false },
                ],
              },
              {
                id: "q-3",
                dimension: "failure_and_recovery_states",
                detectedAmbiguity: "Duplicate retry handling",
                question: "How to handle duplicate POSTs?",
                options: [
                  { id: "a", label: "Unique idempotency key", tradeoffNote: "Exact-once", recommended: true },
                  { id: "b", label: "Best effort", tradeoffNote: "Double charge risk", recommended: false },
                ],
              },
            ],
            lockedAssumptions: [],
          });
        }
        return req.schema.parse({
          features: [
            {
              id: "FEAT-01",
              title: "Idempotent Charge Recording",
              outcomeSummary: "Record charges without duplicates",
              stories: [
                {
                  id: "US-001",
                  featureId: "FEAT-01",
                  sliceOrder: 1,
                  title: "Post idempotent ledger entry",
                  asA: "Merchant API",
                  iWant: "post an idempotent charge",
                  soThat: "retries never double-bill",
                  independentDemoProof: "POST /charges twice with same key returns 1 row",
                  touchpoints: {
                    entrySurface: "POST /api/charges",
                    domainLogic: "src/ledger/post-charge.ts",
                    persistenceOrExternal: "PostgreSQL ledger_entries table",
                  },
                  linkedAssumptionIds: [],
                },
              ],
            },
          ],
        });
      },
    };

    const triage = await runStage1SocraticTriage({
      rawPrompt: "Build a billing ledger microservice",
      llm: mockLlm,
      critiqueCustomRules: "Max p99 latency 80ms; reject microservices when 1 Postgres table suffices.",
    });
    expect(capturedSystemPrompts[0]).toContain("ADVERSARIAL PEER");
    expect(capturedSystemPrompts[0]).toContain("80ms");

    await runStage2VerticalStories({
      triage: {
        ...triage,
        lockedAssumptions: [
          {
            id: "ASM-001",
            dimension: "failure_and_recovery_states",
            statement: "Unique idempotency key",
            source: "user_confirmed",
          },
        ],
      },
      llm: mockLlm,
      critiquePosture: "standard",
    });
    expect(capturedSystemPrompts[1]).toContain("STANDARD COLLABORATIVE");
  });

  it("compiles handoff prompt and bundle exports with .agents/rules/colleague.md (trigger: always_on), idempotent CLAUDE.md, and .cursorrules", () => {
    const doc = SpecIterationDocumentSchema.parse({
      projectId: "11111111-2222-4333-8444-555555555555",
      iterationNumber: 1,
      stage: "stage_4_tests",
      critiquePosture: "adversarial",
      critiqueCustomRules: "Enforce SOC2 audit log on mutations; p95 < 100ms.",
      triage: {
        projectTitle: "Audit Service",
        rawPrompt: "Build an audit log service",
        scopedVisionSummary: "Append-only audit trail.",
        primaryActors: ["Admin"],
        explicitOutOfScopeV1: ["SIEM streaming"],
        questions: [],
        lockedAssumptions: [
          {
            id: "ASM-001",
            dimension: "security_auth_and_rate_limits",
            statement: "Immutable rows",
            source: "user_confirmed",
          },
        ],
      },
      features: [
        {
          id: "FEAT-01",
          title: "Audit Trail",
          outcomeSummary: "Immutable event capture",
          stories: [
            {
              id: "US-001",
              featureId: "FEAT-01",
              sliceOrder: 1,
              title: "Write immutable audit event",
              asA: "Admin",
              iWant: "record audit events",
              soThat: "mutations are traceable",
              independentDemoProof: "POST /audit persists row",
              touchpoints: {
                entrySurface: "POST /api/audit",
                domainLogic: "src/audit.ts",
                persistenceOrExternal: "PostgreSQL audit_events",
              },
              linkedAssumptionIds: ["ASM-001"],
            },
          ],
        },
      ],
      criteria: [
        {
          id: "REQ-001",
          storyId: "US-001",
          category: "happy_path",
          title: "Persist audit row",
          gwt: { given: ["valid actor"], when: "POST /api/audit", then: ["201 row stored"] },
          ears: {
            pattern: "event_driven",
            systemName: "Audit API",
            triggerOrCondition: "POST /api/audit arrives",
            shallResponse: "insert immutable row",
            rendered: "WHEN POST /api/audit arrives, THE Audit API SHALL insert immutable row.",
          },
          coaching: { whyItMatters: "Compliance", failureModePrevented: "Lost audit trail" },
        },
      ],
      testCases: [
        {
          id: "TC-001",
          title: "Inserts audit row",
          tier: "api_contract",
          verifiesReqIds: ["REQ-001"],
          targetFilePath: "tests/audit.test.ts",
          skeletonCode: "test('audit', () => { expect(201).toBe(201); });",
          deterministicAssertions: ["status === 201"],
        },
      ],
      recommendedMcps: [],
      targetDialectId: "anthropic-claude",
      createdAt: new Date().toISOString(),
    });

    const claudeDialect = BUILTIN_DIALECT_PROFILES.find((d) => d.id === "anthropic-claude")!;
    const handoff = compileAgentHandoffPrompt(doc, claudeDialect);
    expect(handoff.prompt).toContain("<critique_posture>");
    expect(handoff.prompt).toContain("ADVERSARIAL PEER");
    expect(handoff.prompt).toContain("SOC2");

    const bundle = exportSpecBundleFiles(doc, claudeDialect);
    const colleagueFile = bundle.find((f) => f.path === ".agents/rules/colleague.md");
    const claudeMdFile = bundle.find((f) => f.path === "CLAUDE.md");
    const cursorRulesFile = bundle.find((f) => f.path === ".cursorrules");

    expect(colleagueFile).toBeDefined();
    expect(colleagueFile?.content).toMatch(/^---\r?\ntrigger:\s*always_on\r?\n---/);
    expect(colleagueFile?.content).toContain("SOC2");
    expect(claudeMdFile?.content).toContain("ADVERSARIAL PEER");
    expect(cursorRulesFile?.content).toContain("ADVERSARIAL PEER");

    // Verify idempotent CLAUDE.md upsert preserves user's existing sections
    const existingClaude = "# My Team Monorepo\n\nRun `pnpm test` before opening PRs.\n";
    const mergedOnce = upsertClaudeMdCritiquePosture(existingClaude, {
      mode: "adversarial",
      customRules: "Cap memory < 256MB.",
    });
    expect(mergedOnce).toContain("# My Team Monorepo");
    expect(mergedOnce).toContain("Run `pnpm test` before opening PRs.");
    expect(mergedOnce).toContain("Cap memory < 256MB.");

    const mergedTwice = upsertClaudeMdCritiquePosture(mergedOnce, {
      mode: "standard",
      customRules: "Updated budget.",
    });
    expect(mergedTwice).toContain("# My Team Monorepo");
    expect(mergedTwice).toContain("STANDARD COLLABORATIVE");
    expect(mergedTwice).not.toContain("Cap memory < 256MB.");

    const colleagueStandalone = renderAntigravityColleagueRuleMarkdown({ mode: "adversarial" });
    expect(colleagueStandalone).toMatch(/^---\r?\ntrigger:\s*always_on\r?\n---/);
    const cursorMdc = renderCursorCritiqueRuleMarkdown({
      mode: "adversarial",
      mdcFrontmatter: true,
    });
    expect(cursorMdc).toContain("alwaysApply: true");
  });
});
