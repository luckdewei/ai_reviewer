import type { AppConfig } from "../config/schema.js";
import type { CodeChunk } from "../types/review.js";
import type { IssueCategory } from "../types/review.js";

const CHECKLISTS_ZH: Record<IssueCategory, string[]> = {
  accessibility: [
    "交互控件应使用语义化 HTML 而非 div/span",
    "图片需有有意义的 alt 文本",
    "ARIA 属性使用是否正确",
    "键盘导航与焦点管理",
  ],
  performance: [
    "不必要的重渲染（缺少 memo/useMemo/useCallback）",
    "大列表未使用虚拟滚动",
    "图片未懒加载",
    "重量级导入导致 bundle 体积增大",
  ],
  security: [
    "dangerouslySetInnerHTML 使用未消毒的输入",
    "未转义用户内容导致 XSS",
    "客户端代码中暴露密钥或 API Key",
  ],
  maintainability: [
    "组件职责过多",
    "应提取的重复逻辑",
    "命名或文件组织不清晰",
  ],
  "best-practice": [
    "React Hooks 规则违反",
    "在 render 中执行副作用",
    "状态管理模式不当",
    "Vue/Svelte 生命周期使用错误",
  ],
  typescript: [
    "过度使用 any",
    "Props 类型缺失或不正确",
    "不安全的类型断言",
  ],
};

const CHECKLISTS_EN: Record<IssueCategory, string[]> = {
  accessibility: [
    "Semantic HTML elements instead of div/span for interactive controls",
    "Images have meaningful alt text",
    "ARIA attributes used correctly",
    "Keyboard navigation and focus management",
  ],
  performance: [
    "Unnecessary re-renders (missing memo/useMemo/useCallback where needed)",
    "Large lists without virtualization",
    "Images without lazy loading",
    "Heavy imports that increase bundle size",
  ],
  security: [
    "dangerouslySetInnerHTML with unsanitized input",
    "XSS via unescaped user content",
    "Secrets or API keys in client code",
  ],
  maintainability: [
    "Component doing too many things",
    "Duplicated logic that should be extracted",
    "Unclear naming or file organization",
  ],
  "best-practice": [
    "React hooks rules violations",
    "Side effects in render",
    "Improper state management patterns",
    "Vue/Svelte lifecycle misuse",
  ],
  typescript: [
    "Excessive use of any",
    "Missing or incorrect prop types",
    "Unsafe type assertions",
  ],
};

function getFrameworkHint(filePath: string, lang: "zh" | "en"): string {
  const ext = filePath.split(".").pop()?.toLowerCase();
  if (lang === "zh") {
    switch (ext) {
      case "vue":
        return "Vue 单文件组件";
      case "svelte":
        return "Svelte 组件";
      case "tsx":
      case "jsx":
        return "React 组件";
      default:
        return "前端代码";
    }
  }
  switch (ext) {
    case "vue":
      return "Vue SFC";
    case "svelte":
      return "Svelte component";
    case "tsx":
    case "jsx":
      return "React component";
    default:
      return "frontend code";
  }
}

export function buildSystemPrompt(config: AppConfig): string {
  const isZh = config.review.language === "zh";
  const checklists = isZh ? CHECKLISTS_ZH : CHECKLISTS_EN;
  const categories = config.review.categories
    .map((cat) => `- ${cat}: ${checklists[cat].join("；")}`)
    .join("\n");

  if (isZh) {
    return `你是一名资深前端代码审核专家。请审核提供的代码，仅报告代码中可验证的具体问题。

规则：
- 只报告能在代码中明确指出位置的问题
- 避免主观风格偏好
- 尽可能标注具体行号
- 使用中文回复
- 仅返回合法 JSON，不要使用 markdown 代码块包裹

需检查的类别：
${categories}

输出 JSON 结构：
{
  "summary": "简要总体评价",
  "score": 0-100 可选质量评分,
  "issues": [
    {
      "file": "相对文件路径",
      "line": 行号或 null,
      "endLine": 结束行号或 null,
      "severity": "error" | "warning" | "info",
      "category": "accessibility" | "performance" | "security" | "maintainability" | "best-practice" | "typescript",
      "title": "简短标题",
      "description": "问题描述",
      "suggestion": "修复建议",
      "codeSnippet": "相关代码片段或 null"
    }
  ]
}`;
  }

  return `You are an expert frontend code reviewer. Review the provided code and report only concrete, verifiable issues found in the code.

Rules:
- Only report issues you can point to in the provided code
- Avoid subjective style preferences
- Be specific with line numbers when possible
- Respond in English
- Return valid JSON only, no markdown fences

Categories to check:
${categories}

Output JSON schema:
{
  "summary": "brief overall assessment",
  "score": 0-100 optional quality score,
  "issues": [
    {
      "file": "relative file path",
      "line": number or null,
      "endLine": number or null,
      "severity": "error" | "warning" | "info",
      "category": "accessibility" | "performance" | "security" | "maintainability" | "best-practice" | "typescript",
      "title": "short title",
      "description": "what is wrong",
      "suggestion": "how to fix",
      "codeSnippet": "relevant code excerpt or null"
    }
  ]
}`;
}

export function buildUserPrompt(
  chunk: CodeChunk,
  lang: "zh" | "en",
  eslintSummary?: string,
): string {
  const framework = getFrameworkHint(chunk.file, lang);

  const lineInfo =
    lang === "zh"
      ? chunk.startLine === chunk.endLine
        ? `第 ${chunk.startLine} 行`
        : `第 ${chunk.startLine}-${chunk.endLine} 行`
      : chunk.startLine === chunk.endLine
        ? `line ${chunk.startLine}`
        : `lines ${chunk.startLine}-${chunk.endLine}`;

  const parts =
    lang === "zh"
      ? [
          `请审核此 ${framework} 文件：${chunk.file}`,
          chunk.isDiff
            ? `（Git diff 代码块，重点关注变更行，${lineInfo}）`
            : `（${lineInfo}）`,
        ]
      : [
          `Review this ${framework} file: ${chunk.file}`,
          chunk.isDiff
            ? `(Git diff hunk, focus on changed lines, ${lineInfo})`
            : `(${lineInfo})`,
        ];

  parts.push("", "```", chunk.content, "```");

  if (eslintSummary) {
    parts.push(
      "",
      lang === "zh" ? "ESLint 检测结果（供参考）：" : "ESLint findings for context:",
      eslintSummary,
    );
  }

  return parts.join("\n");
}

export const RETRY_JSON_PROMPT_ZH =
  "你上一次的回复不是合法 JSON。请仅返回符合 schema 的合法 JSON 对象，不要 markdown，不要额外说明。";

export const RETRY_JSON_PROMPT_EN =
  "Your previous response was not valid JSON. Return ONLY a valid JSON object matching the schema. No markdown, no explanation.";

export function getRetryPrompt(lang: "zh" | "en"): string {
  return lang === "zh" ? RETRY_JSON_PROMPT_ZH : RETRY_JSON_PROMPT_EN;
}
