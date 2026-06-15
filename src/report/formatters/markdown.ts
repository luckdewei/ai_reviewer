import type { ReviewReport, Severity } from "../../types/review.js";

const SEVERITY_EMOJI: Record<Severity, string> = {
  error: "🔴",
  warning: "🟡",
  info: "🔵",
};

export function formatMarkdown(report: ReviewReport): string {
  const lines: string[] = [];

  lines.push("# AI Frontend Code Review Report");
  lines.push("");
  lines.push(`- **Model:** ${report.model}`);
  lines.push(`- **Files reviewed:** ${report.reviewedFiles.length}`);
  lines.push(`- **Duration:** ${(report.durationMs / 1000).toFixed(1)}s`);
  if (report.score !== undefined) {
    lines.push(`- **Score:** ${report.score}/100`);
  }
  lines.push("");
  lines.push("## Summary");
  lines.push("");
  lines.push(report.summary);
  lines.push("");

  const errors = report.issues.filter((i) => i.severity === "error").length;
  const warnings = report.issues.filter((i) => i.severity === "warning").length;
  const infos = report.issues.filter((i) => i.severity === "info").length;

  lines.push("## Issue Statistics");
  lines.push("");
  lines.push(`| Severity | Count |`);
  lines.push(`|----------|-------|`);
  lines.push(`| Error    | ${errors} |`);
  lines.push(`| Warning  | ${warnings} |`);
  lines.push(`| Info     | ${infos} |`);
  lines.push("");

  if (report.issues.length === 0) {
    lines.push("No issues found.");
    return lines.join("\n");
  }

  lines.push("## Issues");
  lines.push("");

  for (const issue of report.issues) {
    const location = issue.line ? `${issue.file}:${issue.line}` : issue.file;
    lines.push(
      `### ${SEVERITY_EMOJI[issue.severity]} ${issue.title}`,
    );
    lines.push("");
    lines.push(`- **Location:** \`${location}\``);
    lines.push(`- **Severity:** ${issue.severity}`);
    lines.push(`- **Category:** ${issue.category}`);
    lines.push("");
    lines.push(issue.description);
    lines.push("");
    lines.push("**Suggestion:**");
    lines.push("");
    lines.push(issue.suggestion);
    if (issue.codeSnippet) {
      lines.push("");
      lines.push("```");
      lines.push(issue.codeSnippet);
      lines.push("```");
    }
    lines.push("");
  }

  lines.push("## Reviewed Files");
  lines.push("");
  for (const file of report.reviewedFiles) {
    lines.push(`- \`${file}\``);
  }

  return lines.join("\n");
}
