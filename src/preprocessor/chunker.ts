import type { CollectedFile } from "../collector/files.js";
import type { AppConfig } from "../config/schema.js";
import type { CodeChunk } from "../types/review.js";

export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function filesToChunks(files: CollectedFile[]): CodeChunk[] {
  return files.map((file) => {
    const lineCount = file.content.split("\n").length;
    return {
      file: file.relativePath,
      content: file.content,
      startLine: 1,
      endLine: lineCount,
      isDiff: false,
    };
  });
}

export function chunkContent(
  chunk: CodeChunk,
  config: AppConfig,
): CodeChunk[] {
  const maxTokens = config.review.chunkSizeTokens;
  const tokens = estimateTokens(chunk.content);

  if (tokens <= maxTokens) {
    return [chunk];
  }

  const lines = chunk.content.split("\n");
  const chunks: CodeChunk[] = [];
  let currentLines: string[] = [];
  let currentStart = chunk.startLine;
  let lineIndex = 0;

  while (lineIndex < lines.length) {
    currentLines.push(lines[lineIndex]);
    const currentContent = currentLines.join("\n");

    if (estimateTokens(currentContent) >= maxTokens && currentLines.length > 1) {
      const lastLine = currentLines.pop()!;
      chunks.push({
        file: chunk.file,
        content: currentLines.join("\n"),
        startLine: currentStart,
        endLine: currentStart + currentLines.length - 1,
        isDiff: chunk.isDiff,
      });
      currentStart = currentStart + currentLines.length;
      currentLines = [lastLine];
    }

    lineIndex++;
  }

  if (currentLines.length > 0) {
    chunks.push({
      file: chunk.file,
      content: currentLines.join("\n"),
      startLine: currentStart,
      endLine: currentStart + currentLines.length - 1,
      isDiff: chunk.isDiff,
    });
  }

  return chunks;
}

export function chunkAll(
  chunks: CodeChunk[],
  config: AppConfig,
): CodeChunk[] {
  return chunks.flatMap((chunk) => chunkContent(chunk, config));
}
