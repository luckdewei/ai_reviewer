import type { ReviewReport, Severity } from "../../types/review.js";

const SEVERITY_EMOJI: Record<Severity, string> = {
  error: "🔴",
  warning: "🟡",
  info: "🔵",
};

const SEVERITY_LABELS: Record<Severity, string> = {
  error: "错误",
  warning: "警告",
  info: "提示",
};

export function formatMarkdown(report: ReviewReport): string {
  const lines: string[] = [];

  lines.push("# AI 前端代码审核报告");
  lines.push("");
  lines.push(`- **模型：** ${report.model}`);
  lines.push(`- **已审核文件：** ${report.reviewedFiles.length} 个`);
  lines.push(`- **耗时：** ${(report.durationMs / 1000).toFixed(1)} 秒`);
  if (report.score !== undefined) {
    lines.push(`- **评分：** ${report.score}/100`);
  }
  lines.push("");
  lines.push("## 总结");
  lines.push("");
  lines.push(report.summary);
  lines.push("");

  const errors = report.issues.filter((i) => i.severity === "error").length;
  const warnings = report.issues.filter((i) => i.severity === "warning").length;
  const infos = report.issues.filter((i) => i.severity === "info").length;

  lines.push("## 问题统计");
  lines.push("");
  lines.push(`| 严重程度 | 数量 |`);
  lines.push(`|----------|------|`);
  lines.push(`| 错误     | ${errors} |`);
  lines.push(`| 警告     | ${warnings} |`);
  lines.push(`| 提示     | ${infos} |`);
  lines.push("");

  if (report.issues.length === 0) {
    lines.push("未发现问题。");
    return lines.join("\n");
  }

  lines.push("## 问题详情");
  lines.push("");

  for (const issue of report.issues) {
    const location = issue.line ? `${issue.file}:${issue.line}` : issue.file;
    lines.push(`### ${SEVERITY_EMOJI[issue.severity]} ${issue.title}`);
    lines.push("");
    lines.push(`- **位置：** \`${location}\``);
    lines.push(`- **严重程度：** ${SEVERITY_LABELS[issue.severity]}`);
    lines.push(`- **分类：** ${issue.category}`);
    lines.push("");
    lines.push(issue.description);
    lines.push("");
    lines.push("**修复建议：**");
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

  lines.push("## 已审核文件");
  lines.push("");
  for (const file of report.reviewedFiles) {
    lines.push(`- \`${file}\``);
  }

  return lines.join("\n");
}
