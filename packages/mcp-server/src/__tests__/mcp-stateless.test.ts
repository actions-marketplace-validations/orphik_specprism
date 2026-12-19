import { describe, expect, it } from "vitest";
import { parseInvariantsYaml } from "@specprism/core";
import {
  dispatchStatelessMcpJsonRpc,
  handleStatelessMcpRequest,
  V3_MCP_TOOL_NAMES,
} from "../index.js";

describe("@specprism/mcp-server v3 — 3-tool stateless MCP", () => {
  it("exposes strictly 3 v3 tools on tools/list and GET handshake", async () => {
    const getRes = await handleStatelessMcpRequest(new Request("https://spec-prism.app/mcp"));
    expect(getRes.status).toBe(200);
    const getJson = (await getRes.json()) as { version: string; tools: string[] };
    expect(getJson.version).toBe("3.0.0");
    expect(getJson.tools).toEqual([...V3_MCP_TOOL_NAMES]);

    const listRes = await dispatchStatelessMcpJsonRpc({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/list",
    });
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as { result: { tools: Array<{ name: string }> } };
    const names = listJson.result.tools.map((t) => t.name);
    expect(names).toEqual([
      "specprism_refract",
      "specprism_gate",
      "specprism_lock_invariant",
    ]);
  });

  it("rejects retired legacy v2 tools like specprism_board with 404 / -32601", async () => {
    const res = await dispatchStatelessMcpJsonRpc({
      jsonrpc: "2.0",
      id: 99,
      method: "tools/call",
      params: { name: "specprism_board", arguments: {} },
    });
    expect(res.status).toBe(404);
    const json = (await res.json()) as { error: { code: number; message: string } };
    expect(json.error.code).toBe(-32601);
    expect(json.error.message).toContain("specprism_refract");
  });

  it("runs specprism_refract with Pre-Prompt Guardrails and emits parseable invariants YAML", async () => {
    const res = await dispatchStatelessMcpJsonRpc({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: {
        name: "specprism_refract",
        arguments: {
          ideaPrompt: "Build a Kalshi perps trading adapter with integer margin sizing.",
          projectName: "deltaveris-perps",
          guardrailPresets: ["integer_money_math", "sandbox_demo_first"],
          customGuardrails: ["Isolated margin only; reject Cross margin."],
          enableLlm: false,
        },
      },
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      result: {
        structuredContent: {
          invariantsYaml: string;
          bootstrapCharter: string;
          critiquePosture: { mode: string };
        };
      };
    };
    expect(json.result.structuredContent.critiquePosture.mode).toBe("adversarial");
    expect(json.result.structuredContent.bootstrapCharter).toContain("Project Bootstrap Charter");
    const parsed = parseInvariantsYaml(json.result.structuredContent.invariantsYaml);
    expect(parsed.project).toBe("deltaveris-perps");
    expect(parsed.invariants.some((i) => i.rule.includes("Isolated margin only"))).toBe(true);
  });

  it("runs specprism_gate silently on clean PASS and blocks fake-test slop", async () => {
    const cleanDiff = [
      "diff --git a/src/hello.ts b/src/hello.ts",
      "--- a/src/hello.ts",
      "+++ b/src/hello.ts",
      "@@ -1,1 +1,2 @@",
      "+export const HELLO = 'world';",
    ].join("\n");

    const passRes = await dispatchStatelessMcpJsonRpc({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: { name: "specprism_gate", arguments: { gitDiff: cleanDiff } },
    });
    expect(passRes.status).toBe(200);
    const passJson = (await passRes.json()) as {
      result: {
        content: Array<{ text: string }>;
        structuredContent: { report: { verdict: string; findings: unknown[] } };
      };
    };
    expect(passJson.result.structuredContent.report.verdict).toBe("PASS");
    expect(passJson.result.structuredContent.report.findings).toHaveLength(0);
    expect(passJson.result.content[0]?.text).toContain("SpecPrism Gate: PASS");

    const badDiff = [
      "diff --git a/src/pay.test.ts b/src/pay.test.ts",
      "--- a/src/pay.test.ts",
      "+++ b/src/pay.test.ts",
      "@@ -1,1 +1,2 @@",
      "+it.skip('broken auth test', () => { expect(true).toBe(true); });",
    ].join("\n");

    const blockRes = await dispatchStatelessMcpJsonRpc({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: { name: "specprism_gate", arguments: { gitDiff: badDiff } },
    });
    const blockJson = (await blockRes.json()) as {
      result: { structuredContent: { report: { verdict: string } } };
    };
    expect(blockJson.result.structuredContent.report.verdict).toBe("BLOCK");
  });

  it("[TC-004] upserts sequential and explicit invariants via specprism_lock_invariant", async () => {
    const firstRes = await dispatchStatelessMcpJsonRpc({
      jsonrpc: "2.0",
      id: 5,
      method: "tools/call",
      params: {
        name: "specprism_lock_invariant",
        arguments: {
          project: "billing-api",
          category: "money_math",
          rule: "Compute invoice totals using integer cents only; never parseFloat.",
          forbid_patterns: ["\\bparseFloat\\s*\\("],
          require_negative_test: true,
        },
      },
    });
    expect(firstRes.status).toBe(200);
    const firstJson = (await firstRes.json()) as {
      result: {
        structuredContent: {
          invariant: { id: string };
          invariantsYaml: string;
          totalInvariants: number;
        };
      };
    };
    expect(firstJson.result.structuredContent.invariant.id).toBe("INV-001");
    expect(firstJson.result.structuredContent.totalInvariants).toBe(1);

    const secondRes = await dispatchStatelessMcpJsonRpc({
      jsonrpc: "2.0",
      id: 6,
      method: "tools/call",
      params: {
        name: "specprism_lock_invariant",
        arguments: {
          invariantsYaml: firstJson.result.structuredContent.invariantsYaml,
          category: "auth",
          rule: "Reject unauthenticated refunds with HTTP 401 before database writes.",
          require_negative_test: true,
        },
      },
    });
    const secondJson = (await secondRes.json()) as {
      result: {
        structuredContent: {
          invariant: { id: string };
          totalInvariants: number;
        };
      };
    };
    expect(secondJson.result.structuredContent.invariant.id).toBe("INV-002");
    expect(secondJson.result.structuredContent.totalInvariants).toBe(2);
  });
});
