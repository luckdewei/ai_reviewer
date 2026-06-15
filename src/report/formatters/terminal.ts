import chalk from "chalk";
import Table from "cli-table3";
import type { ReviewReport, Severity } from "../types/review.js";

const SEVERITY_COLORS: Record<Severity, (text: string) => string> = {
  error: chalk.red.bold,
  warning: chalk.yellow,
  info: chalk.blue,
};

const SEVERITY_LABELS: Record<Severity, string> = {
  error: "ERROR",
  warning: "WARN ",
  info: "INFO ",
};

export function formatTerminal(report: ReviewReport): string {
  const lines: string[] = [];

  lines.push("");
  lines.push(chalk.bold.cyan("AI Frontend Code Review"));
  lines.push(chalk.gray("─".repeat(50)));
  lines.push(`Model: ${report.model}`);
  lines.push(`Files reviewed: ${report.reviewedFiles.length}`);
  lines.push(`Duration: ${(report.durationMs / 1000).toFixed(1)}s`);
  if (report.score !== undefined) {
    lines.push(`Score: ${report.score}/100`);
  }
  lines.push("");
  lines.push(chalk.bold("Summary:"));
  lines.push(report.summary);
  lines.push("");

  const counts = countBySeverity(report);
  lines.push(
    `Issues: ${chalk.red(String(counts.error))} errors, ${chalk.yellow(String(counts.warning))} warnings, ${chalk.blue(String(counts.info))} info`,
  );
  lines.push("");

  if (report.issues.length === 0) {
    lines.push(chalk.green("No issues found."));
    return lines.join("\n");
  }

  const table = new Table({
    head: [
      chalk.bold("Severity"),
      chalk.bold("File"),
      chalk.bold("Line"),
      chalk.bold("Category"),
      chalk.bold("Title"),
    ],
    colWidths: [10, 30, 8, 18, 40],
    wordWrap: true,
  });

  for (const issue of report.issues) {
    const color = SEVERITY_COLORS[issue.severity];
    table.push([
      color(SEVERITY_LABELS[issue.severity]),
      issue.file,
      issue.line?.toString() ?? "-",
      issue.category,
      issue.title,
    ]);
  }

  lines.push(table.toString());
  lines.push("");

  for (const issue of report.issues) {
    const color = SEVERITY_COLORS[issue.severity];
    const location = issue.line ? `${issue.file}:${issue.line}` : issue.file;
    lines.push(color(`${SEVERITY_LABELS[issue.severity]} ${location} [${issue.category}]`));
    lines.push(`  ${issue.title}`);
    lines.push(chalk.gray(`  ${issue.description}`));
    lines.push(chalk.green(`  Suggestion: ${issue.suggestion}`));
    if (issue.codeSnippet) {
      lines.push(chalk.dim(`  ${issue.codeSnippet}`));
    }
    lines.push("");
  }

  return lines.join("\n");
}

function countBySeverity(report: ReviewReport): Record<Severity, number> {
  return {
    error: report.issues.filter((i) => i.severity === "error").length,
    warning: report.issues.filter((i) => i.severity === "warning").length,
    info: report.issues.filter((i) => i.severity === "info").length,
  };
}
