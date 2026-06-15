import { describe, expect, it } from "vitest";
import { createReviewer, getReviewerModelName } from "../src/reviewer/factory.js";
import type { AppConfig } from "../src/config/schema.js";

const openaiConfig: AppConfig = {
  provider: "openai",
  include: ["**/*.tsx"],
  exclude: [],
  llm: {
    apiKey: "test-openai-key",
    model: "gpt-4o-mini",
    maxTokens: 4096,
    temperature: 0.2,
  },
  cursor: {
    apiKey: "",
    model: "composer-2.5",
    runtime: "local",
    autoCreatePR: false,
    skipReviewerRequest: true,
    mode: "agent",
  },
  review: {
    categories: ["accessibility"],
    language: "zh",
    maxFileSizeKB: 100,
    chunkSizeTokens: 6000,
    concurrency: 3,
  },
  output: {
    format: "terminal",
    failOn: "error",
  },
  eslint: {
    enabled: false,
  },
};

const cursorConfig: AppConfig = {
  ...openaiConfig,
  provider: "cursor",
  cursor: {
    ...openaiConfig.cursor,
    apiKey: "test-cursor-key",
  },
};

describe("factory", () => {
  it("creates LlmReviewer for openai provider", () => {
    const reviewer = createReviewer(openaiConfig, process.cwd());
    expect(reviewer.getModelName()).toBe("gpt-4o-mini");
  });

  it("creates CursorAgentReviewer for cursor provider", () => {
    const reviewer = createReviewer(cursorConfig, process.cwd());
    expect(reviewer.getModelName()).toBe("composer-2.5");
  });

  it("returns correct model name per provider", () => {
    expect(getReviewerModelName(openaiConfig)).toBe("gpt-4o-mini");
    expect(getReviewerModelName(cursorConfig)).toBe("composer-2.5");
  });
});
