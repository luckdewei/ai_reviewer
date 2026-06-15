export default {
  // 审核引擎：openai（OpenAI 兼容 API）| cursor（Cursor Agent SDK）
  provider: "openai",
  include: ["**/*.{ts,tsx,js,jsx,vue,svelte,css,scss}"],
  exclude: ["**/dist/**", "**/node_modules/**", "**/*.test.*", "**/*.spec.*"],
  llm: {
    apiKey: process.env.OPENAI_API_KEY ?? "",
    baseURL: process.env.OPENAI_BASE_URL,
    model: "gpt-4o-mini",
    maxTokens: 4096,
    temperature: 0.2,
  },
  cursor: {
    apiKey: process.env.CURSOR_API_KEY ?? "",
    model: "composer-2.5",
    runtime: "local", // local | cloud
    // repository: "https://github.com/org/repo", // 云端模式必填
    autoCreatePR: false,
    skipReviewerRequest: true,
    mode: "agent",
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
