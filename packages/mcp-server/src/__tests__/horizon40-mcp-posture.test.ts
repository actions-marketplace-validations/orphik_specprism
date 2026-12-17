import { describe, expect, it } from "vitest";
import { countDirectiveWords, SpecIterationDocumentSchema } from "@specprism/core";
import { dispatchStatelessMcpRpc } from "../index.js";

describe("Horizon 40 — Stateless 12-Tool MCP Selective Critique Posture Injection", () => {
  it("keeps strictly 12 MCP tools, injects <150-word critiquePosture on Stage 1/2/prompts decision boundaries, and preserves valid JSON without bloating report_progress on specprism_board", async () => {
    const toolsList = await dispatchStatelessMcpRpc({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
    });
    const tools = ((toolsList.body.result as { tools: unknown[] }).tools ?? []);
    expect(tools).toHaveLength(12);

    // 1. Stage 01 Socratic Triage injects adversarial posture by default (< 150 words)
    const triageRes = await dispatchStatelessMcpRpc(
      {
        jsonrpc: "2.0",
        id: 2,
        method: "tools/call",
        params: {
          name: "specprism_triage_idea",
          arguments: {
            ideaPrompt: "Build a multi-region Kafka microservice for a 20-user internal admin form",
          },
        },
      },
      {
        actorUserId: "usr_1",
        critiquePosture: "adversarial",
        critiqueCustomRules: "Reject distributed queues below 1,000 req/sec; cap infra at $25/mo.",
      }
    );
    expect(triageRes.status).toBe(200);
    const triageResult = triageRes.body.result as {
      critiquePosture?: { mode: string; directive: string; wordCount: number };
      content: Array<{ text: string }>;
    };
    expect(triageResult.critiquePosture?.mode).toBe("adversarial");
    expect(triageResult.critiquePosture?.directive).toContain("ADVERSARIAL PEER");
    expect(triageResult.critiquePosture?.directive).toContain("$25/mo");
    expect(countDirectiveWords(triageResult.critiquePosture?.directive ?? "")).toBeLessThan(150);
    expect(triageResult.content[0]?.text).toContain("ADVERSARIAL PEER");

    // 2. Stage 02+ Dialect Compile injects posture into compiled handoff
    const sampleDoc = SpecIterationDocumentSchema.parse({
      projectId: "22222222-3333-4444-8555-666666666666",
      iterationNumber: 1,
      stage: "stage_2_stories",
      triage: {
        projectTitle: "Admin Form",
        rawPrompt: "Build an internal admin form",
        scopedVisionSummary: "CRUD admin form backed by Postgres.",
        primaryActors: ["Ops Admin"],
        explicitOutOfScopeV1: ["Kafka"],
        questions: [],
        lockedAssumptions: [],
      },
      features: [
        {
          id: "FEAT-01",
          title: "Admin Form",
          outcomeSummary: "Save admin settings",
          stories: [
            {
              id: "US-001",
              featureId: "FEAT-01",
              sliceOrder: 1,
              title: "Save admin config",
              asA: "Ops Admin",
              iWant: "save config",
              soThat: "ops settings persist",
              independentDemoProof: "POST /config saves row",
              touchpoints: {
                entrySurface: "POST /api/config",
                domainLogic: "src/config.ts",
                persistenceOrExternal: "PostgreSQL configs",
              },
              linkedAssumptionIds: [],
            },
          ],
        },
      ],
      criteria: [],
      testCases: [],
      recommendedMcps: [],
      targetDialectId: "openai-gpt-reasoning",
      createdAt: new Date().toISOString(),
    });

    const compileRes = await dispatchStatelessMcpRpc(
      {
        jsonrpc: "2.0",
        id: 3,
        method: "tools/call",
        params: {
          name: "specprism_compile_dialect",
          arguments: { spec: sampleDoc, dialectId: "openai-gpt-reasoning" },
        },
      },
      {
        actorUserId: "usr_1",
        critiquePosture: "standard",
      }
    );
    const compileResult = compileRes.body.result as {
      critiquePosture?: { mode: string; directive: string };
      prompt: string;
    };
    expect(compileResult.critiquePosture?.mode).toBe("standard");
    expect(compileResult.prompt).toContain("STANDARD COLLABORATIVE");

    // 3. prompts/get includes posture and sets private, no-store when actorUserId is present
    const promptRes = await dispatchStatelessMcpRpc(
      {
        jsonrpc: "2.0",
        id: 4,
        method: "prompts/get",
        params: {
          name: "socratic-scope-coach",
          arguments: { idea: "Add realtime websocket sync" },
        },
      },
      {
        actorUserId: "usr_1",
        critiquePosture: "adversarial",
        critiqueCustomRules: "Private tenant rule: HIPAA BAA required.",
      }
    );
    expect(promptRes.cacheControl).toContain("no-store");
    const promptMsg = (
      promptRes.body.result as { messages: Array<{ content: { text: string } }> }
    ).messages[0]?.content.text;
    expect(promptMsg).toContain("ADVERSARIAL PEER");
    expect(promptMsg).toContain("HIPAA BAA");

    // 4. specprism_board attaches structured JSON critiquePosture ONLY on get_overview / get_contract / reconcile_delta
    const contractRes = await dispatchStatelessMcpRpc(
      {
        jsonrpc: "2.0",
        id: 5,
        method: "tools/call",
        params: {
          name: "specprism_board",
          arguments: { action: "get_contract", workspaceSlug: "acme-core", cardCode: "US-001" },
        },
      },
      {
        actorUserId: "usr_1",
        async resolveWorkspaceCritiquePosture() {
          return { mode: "adversarial", customRules: "Zero N+1 queries." };
        },
        async executeBoardAction() {
          return { code: "US-001", status: "in_progress" };
        },
      }
    );
    const contractResult = contractRes.body.result as {
      critiquePosture?: { mode: string; directive: string };
      content: Array<{ text: string }>;
    };
    expect(contractResult.critiquePosture?.mode).toBe("adversarial");
    // MUST remain 100% valid JSON in content[0].text!
    const parsedContractText = JSON.parse(contractResult.content[0]!.text) as {
      code: string;
      critiquePosture?: { mode: string; directive: string };
    };
    expect(parsedContractText.code).toBe("US-001");
    expect(parsedContractText.critiquePosture?.directive).toContain("Zero N+1 queries.");

    // High-frequency plumbing action (report_progress) MUST NOT inject critiquePosture bloat!
    const progressRes = await dispatchStatelessMcpRpc(
      {
        jsonrpc: "2.0",
        id: 6,
        method: "tools/call",
        params: {
          name: "specprism_board",
          arguments: {
            action: "report_progress",
            workspaceSlug: "acme-core",
            cardCode: "US-001",
            progressPhase: "implementing",
            summary: "Updated route handler",
          },
        },
      },
      {
        actorUserId: "usr_1",
        async resolveWorkspaceCritiquePosture() {
          return { mode: "adversarial", customRules: "Zero N+1 queries." };
        },
        async executeBoardAction() {
          return { reported: true, code: "US-001", status: "in_progress" };
        },
      }
    );
    const progressText = (progressRes.body.result as { content: Array<{ text: string }> })
      .content[0]!.text;
    const parsedProgress = JSON.parse(progressText) as Record<string, unknown>;
    expect(parsedProgress.reported).toBe(true);
    expect(parsedProgress.critiquePosture).toBeUndefined();
  });
});
