import { Agent, CursorAgentError } from "@cursor/sdk";
import type { AgentOptions } from "@cursor/sdk";
import type { AppConfig } from "../config/schema.js";
import type { CodeChunk } from "../types/review.js";
import { parseReviewResponse } from "./parser.js";
import {
  buildSystemPrompt,
  buildUserPrompt,
  getRetryPrompt,
} from "./prompts.js";
import type { ChunkReviewResult, ChunkReviewer } from "./types.js";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildCombinedPrompt(system: string, user: string): string {
  return `${system}\n\n---\n\n${user}`;
}

export class CursorAgentReviewer implements ChunkReviewer {
  private config: AppConfig;
  private cwd: string;

  constructor(config: AppConfig, cwd: string) {
    this.config = config;
    this.cwd = cwd;
  }

  getModelName(): string {
    return this.config.cursor.model;
  }

  async reviewChunk(
    chunk: CodeChunk,
    eslintSummary?: string,
  ): Promise<ChunkReviewResult> {
    const lang = this.config.review.language;
    const systemPrompt = buildSystemPrompt(this.config);
    const userPrompt = buildUserPrompt(chunk, lang, eslintSummary);
    const combined = buildCombinedPrompt(systemPrompt, userPrompt);

    let raw: string;
    try {
      raw = await this.promptWithRetry(combined);
    } catch (err) {
      const message =
        err instanceof CursorAgentError
          ? `Cursor Agent 启动失败：${err.message}`
          : err instanceof Error
            ? err.message
            : "Cursor Agent 请求失败";
      return {
        file: chunk.file,
        summary: lang === "zh" ? "Cursor Agent 审核失败" : "Cursor Agent review failed",
        issues: [],
        parseError: message,
      };
    }

    let parsed = parseReviewResponse(raw, chunk.file);

    if (!parsed.success) {
      try {
        const retryPrompt = buildCombinedPrompt(
          systemPrompt,
          `${userPrompt}\n\n${getRetryPrompt(lang)}`,
        );
        raw = await this.promptWithRetry(retryPrompt);
        parsed = parseReviewResponse(raw, chunk.file);
      } catch {
        // 保留首次解析错误
      }
    }

    if (!parsed.success || !parsed.data) {
      return {
        file: chunk.file,
        summary: lang === "zh" ? "Cursor Agent 响应解析失败" : "Failed to parse Cursor Agent response",
        issues: [],
        parseError: parsed.error ?? (lang === "zh" ? "未知解析错误" : "Unknown parse error"),
      };
    }

    const issues = parsed.data.issues.map((issue) => ({
      ...issue,
      file: issue.file || chunk.file,
      line: issue.line ?? (chunk.isDiff ? chunk.startLine : undefined),
    }));

    return {
      file: chunk.file,
      summary: parsed.data.summary,
      score: parsed.data.score,
      issues,
    };
  }

  private buildAgentOptions(): AgentOptions {
    const { cursor } = this.config;
    const options: AgentOptions = {
      apiKey: cursor.apiKey,
      model: { id: cursor.model },
      mode: cursor.mode,
    };

    if (cursor.runtime === "cloud") {
      if (!cursor.repository) {
        throw new Error("Cursor 云端模式需要配置 cursor.repository（仓库 URL）");
      }
      options.cloud = {
        repos: [
          {
            url: cursor.repository,
            startingRef: cursor.startingRef,
          },
        ],
        autoCreatePR: cursor.autoCreatePR,
        skipReviewerRequest: cursor.skipReviewerRequest,
      };
    } else {
      options.local = {
        cwd: this.cwd,
        settingSources: [],
      };
    }

    return options;
  }

  private async promptWithRetry(
    message: string,
    maxAttempts = 3,
  ): Promise<string> {
    let lastError: unknown;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const result = await Agent.prompt(message, this.buildAgentOptions());

        if (result.status === "error") {
          throw new Error(
            this.config.review.language === "zh"
              ? `Cursor Agent 运行失败（run: ${result.id}）`
              : `Cursor Agent run failed (run: ${result.id})`,
          );
        }

        if (!result.result?.trim()) {
          throw new Error(
            this.config.review.language === "zh"
              ? "Cursor Agent 返回空响应"
              : "Empty response from Cursor Agent",
          );
        }

        return result.result;
      } catch (err) {
        lastError = err;
        if (err instanceof CursorAgentError && !err.isRetryable) {
          throw err;
        }
        if (attempt < maxAttempts - 1) {
          await sleep(1000 * Math.pow(2, attempt));
        }
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error(
          this.config.review.language === "zh"
            ? "Cursor Agent 请求重试后仍失败"
            : "Cursor Agent request failed after retries",
        );
  }
}
