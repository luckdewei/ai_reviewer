import type { AppConfig } from "../config/schema.js";
import { CursorAgentReviewer } from "./cursor-client.js";
import { LlmReviewer } from "./llm-client.js";
import type { ChunkReviewer } from "./types.js";

export function createReviewer(config: AppConfig, cwd: string): ChunkReviewer {
  if (config.provider === "cursor") {
    return new CursorAgentReviewer(config, cwd);
  }
  return new LlmReviewer(config);
}

export function getReviewerModelName(config: AppConfig): string {
  if (config.provider === "cursor") {
    return config.cursor.model;
  }
  return config.llm.model;
}
