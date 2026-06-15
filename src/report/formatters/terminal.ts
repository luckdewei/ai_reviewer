import chalk from "chalk";
import Table from "cli-table3";
import type { ReviewReport, Severity } from "../types/review.js";

const SEVERITY_COLORS: Record<Severity, (text: string) => string> = {
  error: chalk.red.bold,
  warning: chalk.yellow,
  info: chalk.blue,
};

const SEVERITY_LABELS: Record<Severity, string> = {
  error: "错误",
  warning: "警告",
  info: "提示",
};

export function formatTerminal(report: ReviewReport): string {
  const lines: string[] = [];

  lines.push("");
  lines.push(chalk.bold.cyan("AI 前端代码审核报告"));
  lines.push(chalk.gray("─".repeat(50)));
  lines.push(`模型：${report.model}`);
  lines.push(`已审核文件：${report.reviewedFiles.length} 个`);
  lines.push(`耗时：${(report.durationMs / 1000).toFixed(1)} 秒`);
  if (report.score !== undefined) {
    lines.push(`评分：${report.score}/100`);
  }
  lines.push("");
  lines.push(chalk.bold("总结："));
  lines.push(report.summary);
  lines.push("");

  const counts = countBySeverity(report);
  lines.push(
    `问题统计：${chalk.red(String(counts.error))} 个错误，${chalk.yellow(String(counts.warning))} 个警告，${chalk.blue(String(counts.info))} 个提示`,
  );
  lines.push("");

  if (report.issues.length === 0) {
    lines.push(chalk.green("未发现问题。"));
    return lines.join("\n");
  }

  const table = new Table({
    head: [
      chalk.bold("严重程度"),
      chalk.bold("文件"),
      chalk.bold("行号"),
      chalk.bold("分类"),
      chalk.bold("标题"),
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
    lines.push(chalk.green(`  建议：${issue.suggestion}`));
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
