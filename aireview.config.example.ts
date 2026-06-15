export default {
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
    maxFileSizeKB: 100, // 单文件大小上限
    chunkSizeTokens: 6000, // 分块 token 阈值
    concurrency: 3, // 并发请求数
  },
  output: {
    format: "terminal", // terminal | json | markdown
    failOn: "error", // CI 退出策略：none | warning | error
  },
  eslint: {
    enabled: false, // 是否注入 ESLint 结果作为上下文
  },
};
