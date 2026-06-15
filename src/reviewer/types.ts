import type { CodeChunk } from "../types/review.js";
import type { ReviewIssue } from "../types/review.js";

export interface ChunkReviewResult {
  file: string;
  summary: string;
  score?: number;
  issues: ReviewIssue[];
  parseError?: string;
}

/** 代码块审核器统一接口 */
export interface ChunkReviewer {
  reviewChunk(chunk: CodeChunk, eslintSummary?: string): Promise<ChunkReviewResult>;
  getModelName(): string;
}
