import { z } from "zod";
import {
  issueCategorySchema,
  severitySchema,
} from "../config/schema.js";
import type { ReviewIssue, ReviewReport } from "../types/review.js";

const issueSchema = z.object({
  file: z.string(),
  line: z.number().int().positive().nullable().optional(),
  endLine: z.number().int().positive().nullable().optional(),
  severity: severitySchema,
  category: issueCategorySchema,
  title: z.string(),
  description: z.string(),
  suggestion: z.string(),
  codeSnippet: z.string().nullable().optional(),
});

const llmResponseSchema = z.object({
  summary: z.string(),
  score: z.number().min(0).max(100).nullable().optional(),
  issues: z.array(issueSchema).default([]),
});

export interface ParseResult {
  success: boolean;
  data?: {
    summary: string;
    score?: number;
    issues: ReviewIssue[];
  };
  raw?: string;
  error?: string;
}

function normalizeIssue(issue: z.infer<typeof issueSchema>, defaultFile: string): ReviewIssue {
  return {
    file: issue.file || defaultFile,
    line: issue.line ?? undefined,
    endLine: issue.endLine ?? undefined,
    severity: issue.severity,
    category: issue.category,
    title: issue.title,
    description: issue.description,
    suggestion: issue.suggestion,
    codeSnippet: issue.codeSnippet ?? undefined,
  };
}

export function parseReviewResponse(
  raw: string,
  defaultFile: string,
): ParseResult {
  const trimmed = raw.trim();

  let jsonText = trimmed;
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenceMatch) {
    jsonText = fenceMatch[1].trim();
  }

  try {
    const parsed = JSON.parse(jsonText);
    const validated = llmResponseSchema.safeParse(parsed);

    if (!validated.success) {
      return {
        success: false,
        raw,
        error: validated.error.issues.map((i) => i.message).join("; "),
      };
    }

    return {
      success: true,
      data: {
        summary: validated.data.summary,
        score: validated.data.score ?? undefined,
        issues: validated.data.issues.map((issue) =>
          normalizeIssue(issue, defaultFile),
        ),
      },
    };
  } catch (err) {
    return {
      success: false,
      raw,
      error: err instanceof Error ? err.message : "Invalid JSON",
    };
  }
}

export function createEmptyReport(model: string): ReviewReport {
  return {
    summary: "",
    issues: [],
    reviewedFiles: [],
    model,
    durationMs: 0,
  };
}
