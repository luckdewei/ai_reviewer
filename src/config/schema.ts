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
  apiKey: z.string().min(1, "API key is required"),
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
  include: ["**/*.{ts,tsx,js,jsx,vue,svelte,css,scss}"],
  exclude: ["**/dist/**", "**/node_modules/**", "**/*.test.*", "**/*.spec.*"],
  llm: {
    apiKey: process.env.OPENAI_API_KEY ?? "",
    baseURL: process.env.OPENAI_BASE_URL,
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
`;

export const envExampleTemplate = `# OpenAI-compatible API configuration
OPENAI_API_KEY=your-api-key-here
# Optional: use DeepSeek or other compatible providers
# OPENAI_BASE_URL=https://api.deepseek.com
`;
