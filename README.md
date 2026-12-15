# SpecPrism (`specprism`) — File-Locked Kanban Boards, MCP Server & Spec-to-Test Guardrails for Parallel AI Coding Agents

[![npm version](https://img.shields.io/npm/v/specprism?color=6366f1&label=npm%20specprism)](https://www.npmjs.com/package/specprism)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE)
[![MCP 2026-07-28](https://img.shields.io/badge/MCP-2026--07--28%20Stateless-0ea5e9)](https://spec-prism.app/mcp)
[![Glama MCP Server](https://glama.ai/mcp/servers/orphik/specprism/badges/score.svg)](https://glama.ai/mcp/servers/orphik/specprism)
[![Glama MCP Connector](https://glama.ai/mcp/connectors/io.github.orphik/specprism/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.orphik/specprism)
[![M8ven Score](https://m8ven.ai/badge/mcp/orphik-specprism-6e9xd3?v=a4f7c187d124e26a99d32fbbde1d516)](https://m8ven.ai/mcp/orphik-specprism-6e9xd3?s=readme)
[![MCPRush](https://mcprush.com/badge/specprism-ai-product-qa-co-architect-mcp/compact.svg)](https://mcprush.com/to/specprism-ai-product-qa-co-architect-mcp?ref=badge)
[![Serverdex](https://serverdex.io/brand/badge.svg)](https://serverdex.io/server/io-github-orphik-specprism?utm_source=badge)
[![Dogfooded with SpecPrism](https://img.shields.io/badge/Dogfooded%20with-SpecPrism%20100%25%20REQ%E2%86%94TC-8b5cf6)](https://spec-prism.app)

**Traditional boards like Jira, Trello, and Linear are passive sticky notes — hand vague tickets to parallel AI coding agents and you get guessed requirements and overwritten files. SpecPrism gives Claude Code, Cursor, and Antigravity a live 5-lane Kanban board with exclusive file locks (`specprism_board`), conflict-free parallel execution waves, 100% requirement-to-test (`REQ-* <-> TC-*`) contracts, live 4-stage build telemetry, and GitHub PR guardrails.**

> **Free & MIT Open-Core (BYOK, zero token markup):** Free up to 5 Builders + unlimited free read-only Reviewers at **[https://spec-prism.app](https://spec-prism.app)**, or run 100% locally via `npx specprism@latest` and `npx skills add orphik/specprism`. Built on deterministic anti-slop guardrails evolved from [`monkey-paw`](https://github.com/orphik/monkey-paw).

- **Live Web Workbench & 5-Lane File-Locked Kanban Boards (Free Up to 5 Builders · $0 BYOK):** **[https://spec-prism.app](https://spec-prism.app)**
- **Interactive Zero-Login Live Demo Board (Drag Cards & Test Exclusive File Locks):** **[https://spec-prism.app/studio/demo](https://spec-prism.app/studio/demo)**
- **Free PR & Spec Slop Audit ($0-Burn Git Diff Fake-Test & Secret Scanner):** **[https://spec-prism.app/audit](https://spec-prism.app/audit)**
- **Import `spec-kit`, `OpenSpec`, PRDs & Brownfield Code (1-Click Import -> Kanban Board):** **[https://spec-prism.app/import](https://spec-prism.app/import)**
- **Free MCP Server Compliance Grader & Frontier Leaderboard:** **[https://spec-prism.app/mcp-grader](https://spec-prism.app/mcp-grader)** · **[https://spec-prism.app/leaderboard](https://spec-prism.app/leaderboard)**
- **Plans — Free Solo & Small Teams ($0 · Up to 5 Builders) vs. Business Scale ($199/mo Flat · Up to 100 Builders):** **[https://spec-prism.app/team](https://spec-prism.app/team)**
- **SDD & AI Execution Board Comparison (Linear/Jira, Cursor/Devin, `spec-kit`, OpenSpec, AWS Kiro & BMAD):** **[https://spec-prism.app/compare](https://spec-prism.app/compare)**
- **Product & Engineering Interactive Guide (`v2.0`):** **[https://spec-prism.app/guide](https://spec-prism.app/guide)**
- **Blueprint Template Gallery (1-Click Clone to Kanban Board):** **[https://spec-prism.app/examples](https://spec-prism.app/examples)**
- **Official MCP Registry ID:** `io.github.orphik/specprism` (`stdio` & Streamable HTTP `https://spec-prism.app/mcp`)

---

## Pick Your Workflow (By Experience Level)

| Who You Are | Fastest Way to Start | What SpecPrism Gives You |
| :--- | :--- | :--- |
| **PMs, Founders & Small Teams** *(No terminal required)* | Open **[spec-prism.app](https://spec-prism.app)** or try **[spec-prism.app/studio/demo](https://spec-prism.app/studio/demo)** | Plain-English idea -> clarifying questions -> auto-rolled-up Product Roadmap & 5-lane File-Locked Kanban Board with live 4-stage AI progress, Living Architecture Maps, and 4 light/dark themes |
| **Engineers Running Parallel AI Agents** *(Claude Code, Cursor, Antigravity)* | Connect `https://spec-prism.app/mcp` (`sp_pat_*`) + `npx skills add orphik/specprism` | Claim cards with exclusive file locks (`claim_card`), stream live IDE progress (`report_progress`), verify tests & file fences (`submit_uat`), ship merged PRs (`ship_card`), and isolate branches via `npx specprism@latest worktree` |
| **Engineering & QA Teams** *(CI/CD & Post-Code UAT)* | Add `uses: orphik/specprism/action@main` + `verify-run` | Automated PR Spec-Drift Guard, **Post-Code UAT Readiness Rings** (Happy Path % vs. Negative Edge Cases % vs. Guardrails %) across Vitest/Playwright/JUnit XML, and **1-Click Dialect-Tuned Repair Prompts** |

---

## 6 Built-In Malicious Compliance Guardrails

Literal-minded AI coding agents pass happy-path prompts while silently introducing production traps. SpecPrism's Stage 1 & Stage 3 referee checks every feature against 6 concrete failure classes before implementation starts:

1. **`orphaned_state`** — Uncleaned timers, dangling background jobs, or leaked state on cancellation/disconnect.
2. **`partial_mutation`** — Multi-step writes missing transactional rollback or idempotency keys on mid-flight failure.
3. **`auth_boundary_leak`** — Cross-tenant IDOR, missing RBAC/ownership checks, or unauthenticated mutation paths.
4. **`concurrency_race`** — Double-submit, lost-update, or race-condition mutations under parallel requests.
5. **`blast_radius_scale`** — Unbounded list queries, missing pagination/rate limits, or cascading bulk deletes.
6. **`silent_fallback`** — Swallowed upstream errors, fake `200 OK` stubs, or vague anti-slop requirements (*"handle errors gracefully"*).

---

## Quickstart Commands

### 1. Install the Zero-Dependency IDE Agent Skill
```bash
# Works in Antigravity, Claude Code, Cursor, Codex, GitHub Copilot, Windsurf & Gemini CLI
npx skills add orphik/specprism
```
Then tell your agent: **`"Use specprism to plan <your feature idea>"`**.

### 2. Run the `specprism` CLI (Zero Config via `npx`)
```bash
npx specprism@latest --help
npx specprism@latest adopt src/app/api --out .specprism/spec.json --audit-out BROWNFIELD_GAPS.md
npx specprism@latest import .specify/ --out .specprism/spec.json --audit-out LOOPHOLE_AUDIT.md
npx specprism@latest redteam .specprism/spec.json --apply --out REDTEAM_REPORT.md
npx specprism@latest audit-diff specprism/spec.json
npx specprism@latest audit-mcp https://spec-prism.app/mcp --server-json server.json --strict
npx specprism@latest validate specprism/spec.json
npx specprism@latest edit-req specprism/spec.json REQ-001 "WHEN an event arrives, THE System SHALL verify its HMAC-SHA256 signature."
npx specprism@latest issues specprism/spec.json --out ISSUES_BACKLOG.md --gh-script create-issues.sh
npx specprism@latest ci-guard specprism/spec.json --out PR_GUARD.md
npx specprism@latest sync-surface <project-id> .specprism/surface.json --token sp_pat_...
npx specprism@latest verify-run specprism/spec.json vitest-report.json --sync --project-id <project-id> --out UAT_REPORT.md --repair-out REPAIR_PROMPT.md
npx specprism@latest delta v1-spec.json v2-spec.json
npx specprism@latest mcp
```

### 3. Gate Pull Requests & Sync Live UAT Readiness Rings with the GitHub Action
```yaml
# .github/workflows/specprism-guard.yml (auto-included in every .zip export)
- uses: actions/checkout@v4
  with:
    fetch-depth: 0
- uses: orphik/specprism/action@main
  with:
    spec-path: specprism/spec.json
    test-report-path: vitest-report.json # Posts UAT Readiness Scorecard to PR summary
    project-id: YOUR_OPTIONAL_PROJECT_UUID # Syncs live UAT Readiness Ring & /s/[slug] badge
    sync-token: ${{ secrets.SPECPRISM_TOKEN }} # Optional sp_pat_* token from /settings
```

### 4. Connect via Stateless MCP (`2026-07-28`)
Mint an optional cloud-sync token (`sp_pat_*`) at **[https://spec-prism.app/settings](https://spec-prism.app/settings)** or connect anonymously:
```json
{
  "mcpServers": {
    "specprism": {
      "url": "https://spec-prism.app/mcp",
      "headers": {
        "Authorization": "Bearer sp_pat_YOUR_OPTIONAL_SYNC_TOKEN"
      }
    }
  }
}
```
Before installing locally, you can also inspect SpecPrism on **[Glama (`orphik/specprism`)](https://glama.ai/mcp/servers/orphik/specprism)** (and its remote **[Glama Connector](https://glama.ai/mcp/connectors/io.github.orphik/specprism)**) to browse all 12 tool schemas, check its quality score, or test calls live in your browser with the **[Glama MCP Inspector](https://glama.ai/mcp/inspector)**.

---

## Open-Core Monorepo Architecture (MIT)

| Package / Directory | npm Package | Purpose |
| :--- | :--- | :--- |
| [`packages/core`](./packages/core) | [`@specprism/core`](https://www.npmjs.com/package/@specprism/core) | Canonical Zod schemas, 5-stage Socratic pipeline, 6-class exploit taxonomy, YAML dialect compiler & multi-format UAT verifier |
| [`packages/db`](./packages/db) | [`@specprism/db`](https://www.npmjs.com/package/@specprism/db) | Unified PostgreSQL Drizzle ORM (`@electric-sql/pglite` embedded locally, PostgreSQL 17 + `pgvector` in cloud) |
| [`packages/registry-sync`](./packages/registry-sync) | [`@specprism/registry-sync`](https://www.npmjs.com/package/@specprism/registry-sync) | Live OpenRouter, LiteLLM, Official MCP Registry, Smithery & local Ollama discovery |
| [`packages/mcp-server`](./packages/mcp-server) | [`@specprism/mcp-server`](https://www.npmjs.com/package/@specprism/mcp-server) | Zero-session Stateless MCP `2026-07-28` server (`stdio` + Streamable HTTP, 12 cohesive tools incl. `specprism_audit_diff`, `specprism_import_spec`, `specprism_reverse_spec`, `specprism_redteam_spec` & `specprism_board`) |
| [`packages/cli`](./packages/cli) | [`specprism`](https://www.npmjs.com/package/specprism) | Standalone CLI (`worktree`, `adopt`, `redteam`, `audit-diff`, `mutate-check`, `import`, `audit-mcp`, `validate`, `edit-req`, `issues`, `ci-guard`, `verify-run --sync`, `sync-surface`, `delta`, `mcp`) |
| [`dialects/`](./dialects) | Bundled | Hot-reloadable prompt & anti-slop rulebooks for 9 frontier LLM families (Anthropic, OpenAI, Gemini, DeepSeek, Qwen, xAI, Meta, Mistral, Local) |
| [`skills/specprism`](./skills/specprism) | `npx skills add orphik/specprism` | Zero-dependency IDE Agent Skill + deterministic validator & UAT scripts |
| [`action/`](./action) | `orphik/specprism/action@main` | Composite GitHub Action for PR Spec-Drift & Post-Code UAT gates |

---

## Keep SpecPrism Free & Evergreen
SpecPrism is free and MIT open-core. If SpecPrism saves your team hours of rework, consider supporting our 24/7 Evergreen AI & MCP Radar via **[GitHub Sponsors (`@orphik`)](https://github.com/sponsors/orphik)** or at **[spec-prism.app](https://spec-prism.app)**.
