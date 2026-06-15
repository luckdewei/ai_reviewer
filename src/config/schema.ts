import { z } from "zod";

export const severitySchema = z.enum(["error", "warning", "info"]);

export const issueCategorySchema = z.enum([
  "accessibility",
  "performance",
  "security",
  "maintainability",
  "best-practice",
  "typescript",
]);

export const llmConfigSchema = z.object({
  apiKey: z.string().min(1, "必须提供 API Key"),
  baseURL: z.string().url().optional(),
  model: z.string().default("gpt-4o-mini"),
  maxTokens: z.number().int().positive().default(4096),
  temperature: z.number().min(0).max(2).default(0.2),
});

export const reviewConfigSchema = z.object({
  categories: z.array(issueCategorySchema).default([
    "accessibility",
    "performance",
    "security",
    "maintainability",
    "best-practice",
    "typescript",
  ]),
  language: z.enum(["zh", "en"]).default("zh"),
  maxFileSizeKB: z.number().positive().default(100),
  chunkSizeTokens: z.number().positive().default(6000),
  concurrency: z.number().int().positive().default(3),
  maxFiles: z.number().int().positive().optional(),
});

export const outputConfigSchema = z.object({
  format: z.enum(["terminal", "json", "markdown"]).default("terminal"),
  failOn: z.enum(["none", "warning", "error"]).default("error"),
});

export const configSchema = z.object({
  include: z
    .array(z.string())
    .default(["**/*.{ts,tsx,js,jsx,vue,svelte,css,scss}"]),
  exclude: z
    .array(z.string())
    .default(["**/dist/**", "**/node_modules/**", "**/*.test.*", "**/*.spec.*"]),
  llm: llmConfigSchema,
  review: reviewConfigSchema.default({}),
  output: outputConfigSchema.default({}),
  eslint: z
    .object({
      enabled: z.boolean().default(false),
    })
    .default({}),
});

export type AppConfig = z.infer<typeof configSchema>;
export type LlmConfig = z.infer<typeof llmConfigSchema>;
export type ReviewConfig = z.infer<typeof reviewConfigSchema>;
export type OutputConfig = z.infer<typeof outputConfigSchema>;

export const defaultConfigTemplate = `export default {
  // 要审核的文件匹配模式
  include: ["**/*.{ts,tsx,js,jsx,vue,svelte,css,scss}"],
  // 排除的文件/目录
  exclude: ["**/dist/**", "**/node_modules/**", "**/*.test.*", "**/*.spec.*"],
  llm: {
    apiKey: process.env.OPENAI_API_KEY ?? "",
    baseURL: process.env.OPENAI_BASE_URL, // 可选，兼容 DeepSeek 等
    model: "gpt-4o-mini",
    maxTokens: 4096,
    temperature: 0.2,
  },
  review: {
    categories: [
      "accessibility",
      "performance",
      "security",
      "maintainability",
      "best-practice",
      "typescript",
    ],
    language: "zh", // 审核报告语言
    maxFileSizeKB: 100,
    chunkSizeTokens: 6000,
    concurrency: 3,
  },
  output: {
    format: "terminal", // terminal | json | markdown
    failOn: "error", // CI 退出策略：none | warning | error
  },
  eslint: {
    enabled: false, // 是否注入 ESLint 结果作为上下文
  },
};
`;

export const envExampleTemplate = `# OpenAI 兼容 API 配置
OPENAI_API_KEY=your-api-key-here
# 可选：使用 DeepSeek 或其他兼容服务商
# OPENAI_BASE_URL=https://api.deepseek.com
`;
