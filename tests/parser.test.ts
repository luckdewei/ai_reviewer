import { describe, expect, it } from "vitest";
import { parseReviewResponse } from "../src/reviewer/parser.js";
import { aggregateResults, shouldFail } from "../src/report/aggregator.js";
import type { ReviewReport } from "../src/types/review.js";

describe("parser", () => {
  it("parses valid JSON response", () => {
    const raw = JSON.stringify({
      summary: "Looks good overall",
      score: 85,
      issues: [
        {
          file: "src/App.tsx",
          line: 10,
          severity: "warning",
          category: "performance",
          title: "Missing memo",
          description: "Component may re-render unnecessarily",
          suggestion: "Wrap with React.memo",
        },
      ],
    });

    const result = parseReviewResponse(raw, "src/App.tsx");
    expect(result.success).toBe(true);
    expect(result.data?.issues).toHaveLength(1);
    expect(result.data?.issues[0].title).toBe("Missing memo");
  });

  it("parses JSON wrapped in markdown fences", () => {
    const raw = '```json\n{"summary":"ok","issues":[]}\n```';
    const result = parseReviewResponse(raw, "test.ts");
    expect(result.success).toBe(true);
    expect(result.data?.summary).toBe("ok");
  });

  it("returns error for invalid JSON", () => {
    const result = parseReviewResponse("not json", "test.ts");
    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });
});

describe("aggregator", () => {
  it("deduplicates issues with same key", () => {
    const report = aggregateResults(
      [
        {
          file: "a.tsx",
          summary: "s1",
          issues: [
            {
              file: "a.tsx",
              line: 1,
              severity: "warning",
              category: "performance",
              title: "dup",
              description: "d",
              suggestion: "s",
            },
          ],
        },
        {
          file: "a.tsx",
          summary: "s2",
          issues: [
            {
              file: "a.tsx",
              line: 1,
              severity: "warning",
              category: "performance",
              title: "dup",
              description: "d2",
              suggestion: "s2",
            },
          ],
        },
      ],
      "gpt-4o-mini",
      100,
    );
    expect(report.issues).toHaveLength(1);
  });

  it("shouldFail respects failOn level", () => {
    const report: ReviewReport = {
      summary: "test",
      issues: [{ file: "a.ts", severity: "warning", category: "security", title: "t", description: "d", suggestion: "s" }],
      reviewedFiles: ["a.ts"],
      model: "test",
      durationMs: 0,
    };
    expect(shouldFail(report, "none")).toBe(false);
    expect(shouldFail(report, "error")).toBe(false);
    expect(shouldFail(report, "warning")).toBe(true);
  });
});
