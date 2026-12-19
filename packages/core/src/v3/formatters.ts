import type { GateReport } from "./gate-adversarial.js";
import type { RefractionResult } from "./refract.js";

export function formatGateReportMarkdown(report: GateReport): string {
  // Anti-noise Silence Rule: single crisp line on clean PASS
  if (report.verdict === "PASS" && report.findings.length === 0) {
    const mutSuffix = report.mutantsRun > 0 ? `, ${report.mutantsRun} mutants killed` : "";
    return `SpecPrism Gate: PASS (${report.invariantsChecked} invariants checked, ${report.filesChecked} files${mutSuffix}, 0 violations)`;
  }

  const lines: string[] = [
    `## SpecPrism Gate: ${report.verdict}`,
    `Checked ${report.filesChecked} file(s) · ${report.invariantsChecked} invariant(s)` +
      (report.mutantsRun > 0 ? ` · ${report.mutantsRun} mutant(s)` : "") +
      ` · Showing ${report.findings.length}/${report.totalFindingsBeforeClamp} finding(s) (cap ${report.maxFindings})`,
    "",
  ];

  for (const f of report.findings) {
    const loc = f.line ? `${f.file}:${f.line}` : f.file;
    const badge = f.severity === "block" ? "BLOCK" : "WARN";
    lines.push(`### [${badge}] ${f.category} — \`${loc}\` (Layer ${f.layer}${f.invariantId ? ` · ${f.invariantId}` : ""})`);
    lines.push(`- **Evidence:** ${f.evidence}`);
    lines.push(`- **Failure mode:** ${f.failureScenario}`);
    lines.push(`- **Minimal fix:** ${f.minimalFix}`);
    lines.push("");
  }

  if (
    report.comprehensionBrief.riskiestChanges.length > 0 ||
    report.comprehensionBrief.verifyQuestions.length > 0
  ) {
    lines.push("### Comprehension Brief");
    for (const rc of report.comprehensionBrief.riskiestChanges) {
      lines.push(`- Risk: ${rc}`);
    }
    for (const q of report.comprehensionBrief.verifyQuestions) {
      lines.push(`- Verify: ${q}`);
    }
  }

  return lines.join("\n");
}

export function formatRefractionMarkdown(result: RefractionResult): string {
  const lines: string[] = [
    `## SpecPrism Refract: ${result.projectName}`,
    result.problemStatement,
    "",
    "### Architectural Forks",
  ];

  for (const fork of result.forks) {
    const rec = fork.recommended ? " *(recommended)*" : "";
    lines.push(
      `- **${fork.tier.toUpperCase()} — ${fork.label}${rec}:** ${fork.summary} (~${fork.estimatedFiles} files, $${fork.monthlyInfraCostUsd}/mo). First failure mode: ${fork.firstFailureMode}`
    );
  }

  lines.push("", "### Scope Cuts (Do NOT Build in v1)");
  for (const cut of result.scopeCuts) {
    lines.push(`- **Cut ${cut.cut}:** ${cut.why}`);
  }

  lines.push("", `### Starter Invariants (${result.starterInvariants.length})`);
  for (const inv of result.starterInvariants) {
    lines.push(`- **${inv.id}** [${inv.severity}/${inv.category}] (${inv.paths.join(", ")}): ${inv.rule}`);
  }

  return lines.join("\n");
}
