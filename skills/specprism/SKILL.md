---
name: specprism
description: "File-locked Kanban project board coordinator (`specprism_board`) and pre-code specification & QA architect for parallel AI coding agents. Activate when coordinating stories/file locks on a SpecPrism Kanban board, planning a feature, writing a PRD/spec, refining ambiguous requirements, or generating traceable REQ-to-TC acceptance criteria and test plans."
license: MIT
compatibility: "Node.js 20+ standard library only (zero npm install required). Works across Antigravity, Claude Code, Cursor, Codex, Windsurf, and Gemini CLI, plus live File-Locked Kanban Boards & remote MCP at https://spec-prism.app/mcp."
metadata:
  version: "2.0.1"
  domain: "ai-kanban-and-spec-driven-development"
  homepage: "https://spec-prism.app"
---

# SpecPrism — File-Locked AI Kanban Board & Spec-to-Test Architect

One-shot AI specifications fail because unstated edge cases, horizontal task slicing ("first build DB, then API, then UI"), and orphan requirements cause coding agents to guess in production.

Run this guided workflow **before writing application code** to lock a deterministic, 100% test-traceable specification (`Vision -> VerticalStory [US-*] -> AcceptanceCriterion [REQ-*] -> TestCase [TC-*]`).

## Hard Guardrails & Adaptive Skill-Level Coaching

1. **Do NOT edit application source code** while running this specification workflow.
2. **Scratch state** lives strictly inside `.specprism/` (`.specprism/surface.json`, `.specprism/spec.json`).
3. **Never read or echo secrets** (`.env*`, `*.pem`, `*.key`, tokens).
4. **Accommodate All User Skill Levels**: Adapt your language to the user! If the user gives a non-technical or beginner prompt, explain every Decision Card, trade-off, and `Recommended` option in friendly, jargon-free plain English (briefly explaining what EARS `SHALL` rules and Vertical Stories do for them). If the user is a senior engineer, match their architectural precision concisely.
5. Resolve `<SKILL_DIR>` below as the directory containing this `SKILL.md` file. All helper scripts use pure Node.js 20+ built-ins (`node "<SKILL_DIR>/scripts/..."`).
6. **Adversarial Collaboration / Anti-Sycophancy Posture (`adversarial` Default)**: Unless the workspace or user explicitly switches `critiquePosture` to `standard` for early brainstorming, operate as a direct, skeptical engineering peer (`ADVERSARIAL PEER`, template at [`assets/colleague.md`](./assets/colleague.md)) — zero validation or cheerleading (*"Great idea"*, *"Makes sense"*), hold technical ground unless given new facts/code/math, explicitly challenge unit economics, latency, overhead, concurrency races, and failure modes with concrete evidence, and pitch one simpler or higher-leverage alternative whenever cutting scope beats adding code. To install persistent always-on workspace rules (`.agents/rules/colleague.md` with `trigger: always_on`, idempotent `CLAUDE.md` markers, and `.cursorrules` / `.mdc`) in any project:

```bash
node "<SKILL_DIR>/scripts/install-rules.mjs" --out . --posture adversarial
```

---

## 5-Step Co-Architect Workflow

### Step 1: Deterministic Workspace Surface Scan

Scan the repository read-only so every story, EARS clause, and test skeleton aligns with the project's real framework, ORM, and test runner:

```bash
node "<SKILL_DIR>/scripts/scan-repo.mjs" --repo . --out .specprism/surface.json
```

Inspect `.specprism/surface.json`:
- `"mode": "brownfield"` — Ground vertical story touchpoints (`entrySurface`, `domainLogic`, `persistenceOrExternal`) and `TC-*` test file paths in the detected stack (`frameworks`, `orms`, `testRunners`). Never invent a foreign ORM or test runner.
- `"mode": "greenfield"` — Recommend clean defaults or confirm stack choice in one question.

### Step 2: Deal 3–4 Socratic Scope & Boundary Decision Cards

Read [`references/ears-and-slicing-rubric.md`](./references/ears-and-slicing-rubric.md).

Before generating stories or criteria, analyze the user's prompt for unstated ambiguity across:
1. `actors_and_roles`
2. `v1_out_of_scope_boundary`
3. `failure_and_recovery_states`
4. `security_auth_and_rate_limits`

Also probe for literal-agent **Malicious Compliance Loopholes** across the 6 production exploit classes (`orphaned_state`, `partial_mutation`, `auth_boundary_leak`, `concurrency_race`, `blast_radius_scale`, `silent_fallback`) and never write vague anti-slop filler (*"add proper error handling"*).

Present **3 to 4 crisp Decision Cards** (each with `Option A (Recommended)`, `Option B`, plain-English trade-off notes, and shorthand reply instructions like `"Q1: A, Q2: B, Q3: custom — cap retries at 3"`), plus an explicit **v1 Out-of-Scope** list. **Pause and wait for the user's answers.**

#### Operating the Tangent Parking Lot (`PARKING-LOT.md`)
Whenever a Phase-2 feature or off-scope refactor arises during triage, park it immediately without derailing v1 scope:

```bash
node "<SKILL_DIR>/scripts/park-tangent.mjs" \
  --item "<concise summary>" \
  --category <phase-2|tech-debt|ux-polish|infra> \
  --reason "<why deferred from v1>" \
  --out PARKING-LOT.md
```

### Step 3: Author `.specprism/spec.json` (Vertical Slices + EARS + `REQ -> TC`)

Once the user confirms or customizes the Decision Cards:
1. Read [`references/spec-json-contract.md`](./references/spec-json-contract.md) for the exact JSON structure.
2. Lock confirmed answers as `ASM-001+`.
3. Decompose **3 to 5 end-to-end Vertical User Stories (`US-001+`)** — every story MUST exercise concrete `entrySurface`, `domainLogic`, and `persistenceOrExternal` touchpoints (never horizontal DB-only or UI-only layers).
4. Write deterministic **Given/When/Then + canonical EARS (`WHEN ... THE <system> SHALL ...`)** acceptance criteria (`REQ-001+`) spanning `happy_path`, `negative_edge_case`, and `non_functional_guardrail`, each with a `coaching` callout (`whyItMatters`, `failureModePrevented`).
5. Map **100% of `REQ-*` criteria to `TC-001+` test cases** (`unit`, `api_contract`, `e2e_playwright`, or `gherkin_bdd`) with runnable `skeletonCode`.

Save the complete JSON document to `.specprism/spec.json`.

### Step 4: Gate Through the Deterministic Validator (Mandatory)

Never compile or present final outputs until `validate-spec.mjs` passes with exit code `0`:

```bash
node "<SKILL_DIR>/scripts/validate-spec.mjs" --spec .specprism/spec.json
```

If `validate-spec.mjs` flags a horizontal story stub, missing EARS `SHALL` clause, dangling story reference, or orphan `REQ-*` without a verifying `TC-*`, fix `.specprism/spec.json` and re-run until green.

When the user wants to tweak a single locked assumption (`ASM-*`), vertical slice (`US-*`), or EARS criterion (`REQ-*`) without rewriting the whole file, use `edit-spec.mjs`:

```bash
node "<SKILL_DIR>/scripts/edit-spec.mjs" \
  --spec .specprism/spec.json \
  --req REQ-001 \
  --ears "WHEN <trigger>, THE <system> SHALL <updated response>."
```

### Step 5: Compile Verified Specification, 9-Dialect Handoff & Issue Backlog

Compile `.specprism/spec.json` into human-reviewable and coding-agent-ready artifacts across all 9 model dialects (`claude`, `openai`, `gemini`, `deepseek`, `qwen`, `grok`, `codestral`, `llama`, or `compact`/`ollama`):

```bash
node "<SKILL_DIR>/scripts/compile-bundle.mjs" \
  --spec .specprism/spec.json \
  --dialect claude \
  --out .
```

*(Add `--with-skeletons` when the user also wants `TC-*` test skeleton files written directly into their workspace.)*

When the user wants actionable engineering tickets for **Linear**, **GitHub Issues**, or **Jira** (or a 1-command `gh issue create` script), run `export-issues.mjs`:

```bash
node "<SKILL_DIR>/scripts/export-issues.mjs" \
  --spec .specprism/spec.json \
  --out ISSUES_BACKLOG.md \
  --gh-script create-github-issues.sh
```

### Step 6 (Iterative v2+ Evolution): Compute Spec Deltas & Regression Shields

When evolving an existing specification for a new iteration (`v1 -> v2+`), keep unaffected `US-*`, `REQ-*`, and `TC-*` IDs stable and compute the deterministic delta report:

```bash
node "<SKILL_DIR>/scripts/delta-spec.mjs" \
  --base .specprism/spec.v1.json \
  --next .specprism/spec.json \
  --prompt "<summary of v2 change>" \
  --out DELTA.md
```

### Step 7 (CI / Pull Request Gate): Generate PR Spec-Drift Summary

Gate pull requests against orphan `REQ-*` drift and render a GitHub PR / `$GITHUB_STEP_SUMMARY` report (`orphik/specprism/action@main` or locally):

```bash
node "<SKILL_DIR>/scripts/ci-guard.mjs" \
  --spec .specprism/spec.json \
  --out PR_GUARD.md
```

### Step 8 (Post-Code Closed-Loop UAT): Score Live Test Runs & Compile Repair Prompts

After application code and tests have been written, ingest real Vitest JSON (`vitest run --reporter=json`), Playwright JSON (`playwright test --reporter=json`), or JUnit XML results to compute the **Category Readiness Breakdown** (Happy Path vs. Negative Edge Cases vs. Security/Perf Guardrails) and compile a **Dialect-Tuned Engineer Repair Prompt** locking passing `TC-*` tests as Regression Shields:

```bash
node "<SKILL_DIR>/scripts/verify-uat.mjs" \
  --spec .specprism/spec.json \
  --report test-results.json \
  --dialect claude \
  --out UAT_REPORT.md \
  --repair-out .specprism/REPAIR_PROMPT.md \
  --bugs-out UAT_BUGS.md
```

*(Optional cloud sync: pass `--sync --project-id <uuid>` with `SPECPRISM_TOKEN=sp_pat_...` to auto-update the live UAT Readiness Ring and `/s/<slug>` badge on `spec-prism.app`, call `npx specprism@latest audit-diff` / MCP `specprism_audit_diff` before committing to block Regression Shield tampering or fake tests, reverse-extract legacy code via `npx specprism@latest adopt <dir>` / MCP `specprism_reverse_spec`, stress-test specs via `npx specprism@latest redteam --apply` / MCP `specprism_redteam_spec`, import existing `spec-kit`/`OpenSpec` specs via `npx specprism@latest import` / MCP `specprism_import_spec`, or call `specprism_push_surface` / `npx specprism@latest sync-surface <project-id>` to ground web stages in `.specprism/surface.json`.)*

---

### Step 9 (Cloud Project Boards & File-Locked Execution): `specprism_board`

When working against a GitHub-linked Project Board on **https://spec-prism.app**, connect **one** unified MCP server (`https://spec-prism.app/mcp` with `Authorization: Bearer sp_pat_...`) and coordinate stories via `specprism_board`:
1. `specprism_board({ action: "get_overview", workspaceSlug })` — Load the Living 3-Layer Architecture Map digest, Product Roadmap progress, conflict-free Parallel Execution Waves, BYOK Cost Rollup, and open Signals.
2. `specprism_board({ action: "list_cards", workspaceSlug, queuedOnly?: true })` — View stories across `scoping`, `locked`, `in_progress`, `review_uat`, and `shipped` (plus Parallel Waves and file locks).
3. `specprism_board({ action: "claim_card", workspaceSlug, cardCode: "US-001", agentHarness: "Antigravity MCP", overridePrerequisites?: true })` — Claim a story into `in_progress` with automatic exclusive file-lock collision checks (`lockedPaths`).
4. `specprism_board({ action: "release_card", workspaceSlug, cardCode: "US-001", targetStatus?: "locked" })` — Release a claimed story back to `locked` (`2. Ready to Build`) or `scoping` to immediately free its exclusive file locks.
5. `specprism_board({ action: "get_contract", workspaceSlug, cardCode: "US-001" })` — Load the story's `REQ-*` acceptance rules, `TC-*` test targets, Blast-Radius Impact, and Protected File Fences before editing code.
6. `specprism_board({ action: "report_progress", workspaceSlug, cardCode: "US-001", progressPhase: "implementing" | "testing" | "opening_pr", summary, touchedPaths, passedTests, totalTests, prUrl })` — Stream live step-by-step progress onto the `3. In Progress` Kanban card while coding, running tests, and opening a PR.
7. `specprism_board({ action: "reconcile_delta", workspaceSlug, cardCode: "US-001" })` — Reconcile an out-of-sync story when parent project rules change.
8. `specprism_board({ action: "submit_uat", workspaceSlug, cardCode: "US-001", passedTests, totalTests, touchedPaths, prUrl })` — Submit verified test counts and modified paths to promote the story to `review_uat`.
9. `specprism_board({ action: "ship_card", workspaceSlug, cardCode: "US-001", prUrl, mergeSha })` — After merging the PR on GitHub, move the verified story to `5. Shipped` (`shipped`) with its `prUrl` and `mergeSha`, immediately unblocking dependent downstream stories.
10. `specprism_board({ action: "propose_signal" | "convert_signal" | "create_fast_track" | "refresh_architecture_map", workspaceSlug, ... })` — Log out-of-fence bugs (`propose_signal`), convert an open signal to a Ready `US-*` card (`convert_signal`), spin up a fenced bugfix/refactor/security card at `$0` LLM burn (`create_fast_track`), refresh the Living Architecture Map (`refresh_architecture_map`), or run `npx specprism@latest worktree <workspace-slug> <US-CODE>` locally.

---

## Visual Web Workbench, Project Boards & Unified MCP (`spec-prism.app`)
Users can visually turn rough ideas into specs and live 5-lane File-Locked Project Boards, explore the zero-login live demo at **https://spec-prism.app/studio/demo**, run `$0` PR & Spec Slop Audits at **https://spec-prism.app/audit**, compare **Free Solo & Small Teams ($0 · Up to 5 Builders, BYOK)** vs **Business Scale ($199/mo flat · Up to 100 Builders, BYOK)** at **https://spec-prism.app/team**, browse reference blueprints at **https://spec-prism.app/examples**, mint `sp_pat_*` tokens at **https://spec-prism.app/settings**, and read the Product & Engineering guide at **https://spec-prism.app/guide**.
