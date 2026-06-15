export type Severity = "error" | "warning" | "info";

export type IssueCategory =
  | "accessibility"
  | "performance"
  | "security"
  | "maintainability"
  | "best-practice"
  | "typescript";

export interface ReviewIssue {
  file: string;
  line?: number;
  endLine?: number;
  severity: Severity;
  category: IssueCategory;
  title: string;
  description: string;
  suggestion: string;
  codeSnippet?: string;
}

export interface ReviewReport {
  summary: string;
  score?: number;
  issues: ReviewIssue[];
  reviewedFiles: string[];
  model: string;
  durationMs: number;
}

export interface CodeChunk {
  file: string;
  content: string;
  startLine: number;
  endLine: number;
  isDiff?: boolean;
}
