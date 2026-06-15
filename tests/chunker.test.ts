import { describe, expect, it } from "vitest";
import { chunkContent, estimateTokens, filesToChunks } from "../src/preprocessor/chunker.js";
import type { AppConfig } from "../src/config/schema.js";
import type { CodeChunk } from "../src/types/review.js";

const baseConfig: AppConfig = {
  provider: "openai",
  include: ["**/*.tsx"],
  exclude: [],
  llm: {
    apiKey: "test-key",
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
    categories: ["accessibility", "performance", "security", "maintainability", "best-practice", "typescript"],
    language: "zh",
    maxFileSizeKB: 100,
    chunkSizeTokens: 50,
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

describe("chunker", () => {
  it("estimates tokens from character count", () => {
    expect(estimateTokens("abcd")).toBe(1);
    expect(estimateTokens("a".repeat(100))).toBe(25);
  });

  it("converts collected files to chunks", () => {
    const chunks = filesToChunks([
      {
        absolutePath: "/proj/src/App.tsx",
        relativePath: "src/App.tsx",
        content: "line1\nline2\nline3",
      },
    ]);
    expect(chunks).toHaveLength(1);
    expect(chunks[0].startLine).toBe(1);
    expect(chunks[0].endLine).toBe(3);
  });

  it("splits large content into multiple chunks", () => {
    const longContent = Array.from({ length: 100 }, (_, i) => `const x${i} = ${i};`).join("\n");
    const chunk: CodeChunk = {
      file: "big.ts",
      content: longContent,
      startLine: 1,
      endLine: 100,
    };
    const result = chunkContent(chunk, baseConfig);
    expect(result.length).toBeGreaterThan(1);
    expect(result[0].startLine).toBe(1);
    expect(result[result.length - 1].endLine).toBe(100);
  });

  it("keeps small chunks intact", () => {
    const chunk: CodeChunk = {
      file: "small.ts",
      content: "export const a = 1;",
      startLine: 1,
      endLine: 1,
    };
    const result = chunkContent(chunk, baseConfig);
    expect(result).toHaveLength(1);
    expect(result[0].content).toBe(chunk.content);
  });
});
