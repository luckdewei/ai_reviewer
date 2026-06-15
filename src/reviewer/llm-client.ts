import OpenAI from "openai";
import type { AppConfig } from "../config/schema.js";
import type { CodeChunk } from "../types/review.js";
import type { ReviewIssue } from "../types/review.js";
import { parseReviewResponse } from "./parser.js";
import {
  buildSystemPrompt,
  buildUserPrompt,
  getRetryPrompt,
} from "./prompts.js";

export interface ChunkReviewResult {
  file: string;
  summary: string;
  score?: number;
  issues: ReviewIssue[];
  parseError?: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class LlmReviewer {
  private client: OpenAI;
  private config: AppConfig;

  constructor(config: AppConfig) {
    this.config = config;
    this.client = new OpenAI({
      apiKey: config.llm.apiKey,
      baseURL: config.llm.baseURL,
      maxRetries: 0,
    });
  }

  async reviewChunk(
    chunk: CodeChunk,
    eslintSummary?: string,
  ): Promise<ChunkReviewResult> {
    const lang = this.config.review.language;
    const systemPrompt = buildSystemPrompt(this.config);
    const userPrompt = buildUserPrompt(chunk, lang, eslintSummary);

    let raw = await this.callWithRetry(systemPrompt, userPrompt);
    let parsed = parseReviewResponse(raw, chunk.file);

    if (!parsed.success) {
      raw = await this.callWithRetry(systemPrompt, getRetryPrompt(lang), [
        { role: "user", content: userPrompt },
        { role: "assistant", content: raw },
      ]);
      parsed = parseReviewResponse(raw, chunk.file);
    }

    if (!parsed.success || !parsed.data) {
      return {
        file: chunk.file,
        summary: lang === "zh" ? "LLM 响应解析失败" : "Failed to parse LLM response",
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

  private async callWithRetry(
    system: string,
    user: string,
    priorMessages?: { role: "user" | "assistant"; content: string }[],
    maxAttempts = 3,
  ): Promise<string> {
    let lastError: unknown;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [
          { role: "system", content: system },
        ];

        if (priorMessages) {
          for (const msg of priorMessages) {
            messages.push(msg);
          }
        }
        messages.push({ role: "user", content: user });

        const response = await this.client.chat.completions.create({
          model: this.config.llm.model,
          messages,
          max_tokens: this.config.llm.maxTokens,
          temperature: this.config.llm.temperature,
          response_format: { type: "json_object" },
        });

        const content = response.choices[0]?.message?.content;
        if (!content) {
          throw new Error(this.config.review.language === "zh" ? "LLM 返回空响应" : "Empty response from LLM");
        }
        return content;
      } catch (err) {
        lastError = err;
        if (attempt < maxAttempts - 1) {
          await sleep(1000 * Math.pow(2, attempt));
        }
      }
    }

    throw lastError instanceof Error
      ? lastError
      : new Error(this.config.review.language === "zh" ? "LLM 请求重试后仍失败" : "LLM request failed after retries");
  }
}
