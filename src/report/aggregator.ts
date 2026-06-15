import type { ReviewIssue, ReviewReport, Severity } from "../types/review.js";
import type { ChunkReviewResult } from "../reviewer/llm-client.js";

const SEVERITY_ORDER: Record<Severity, number> = {
  error: 0,
  warning: 1,
  info: 2,
};

export function aggregateResults(
  results: ChunkReviewResult[],
  model: string,
  durationMs: number,
): ReviewReport {
  const reviewedFiles = [...new Set(results.map((r) => r.file))];
  const issues = deduplicateIssues(results.flatMap((r) => r.issues));

  issues.sort((a, b) => {
    const sevDiff = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
    if (sevDiff !== 0) return sevDiff;
    if (a.file !== b.file) return a.file.localeCompare(b.file);
    return (a.line ?? 0) - (b.line ?? 0);
  });

  const summaries = results
    .map((r) => r.summary)
    .filter(Boolean);
  const summary =
    summaries.length === 1
      ? summaries[0]
      : summaries.length > 1
        ? summaries.join(" ")
        : "No issues found.";

  const scores = results.map((r) => r.score).filter((s): s is number => s !== undefined);
  const score =
    scores.length > 0
      ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
      : undefined;

  return {
    summary,
    score,
    issues,
    reviewedFiles,
    model,
    durationMs,
  };
}

function deduplicateIssues(issues: ReviewIssue[]): ReviewIssue[] {
  const seen = new Map<string, ReviewIssue>();

  for (const issue of issues) {
    const key = `${issue.file}:${issue.line ?? 0}:${issue.category}:${issue.title}`;
    const existing = seen.get(key);
    if (!existing || SEVERITY_ORDER[issue.severity] < SEVERITY_ORDER[existing.severity]) {
      seen.set(key, issue);
    }
  }

  return [...seen.values()];
}

export function shouldFail(
  report: ReviewReport,
  failOn: "none" | "warning" | "error",
): boolean {
  if (failOn === "none") return false;
  if (failOn === "error") {
    return report.issues.some((i) => i.severity === "error");
  }
  return report.issues.some(
    (i) => i.severity === "error" || i.severity === "warning",
  );
}
