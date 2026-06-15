export default {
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
