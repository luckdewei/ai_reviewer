import type { ReviewReport } from "../../types/review.js";

export function formatJson(report: ReviewReport): string {
  return JSON.stringify(report, null, 2);
}
