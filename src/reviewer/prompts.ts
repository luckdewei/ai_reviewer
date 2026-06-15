import type { AppConfig } from "../config/schema.js";
import type { CodeChunk } from "../types/review.js";
import type { IssueCategory } from "../types/review.js";

const CHECKLISTS: Record<IssueCategory, string[]> = {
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

function getFrameworkHint(filePath: string): string {
  const ext = filePath.split(".").pop()?.toLowerCase();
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
  const lang = config.review.language === "zh" ? "Chinese" : "English";
  const categories = config.review.categories
    .map((cat) => `- ${cat}: ${CHECKLISTS[cat].join("; ")}`)
    .join("\n");

  return `You are an expert frontend code reviewer. Review the provided code and report only concrete, verifiable issues found in the code.

Rules:
- Only report issues you can point to in the provided code
- Avoid subjective style preferences
- Be specific with line numbers when possible
- Respond in ${lang}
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

export function buildUserPrompt(chunk: CodeChunk, eslintSummary?: string): string {
  const framework = getFrameworkHint(chunk.file);
  const lineInfo =
    chunk.startLine === chunk.endLine
      ? `line ${chunk.startLine}`
      : `lines ${chunk.startLine}-${chunk.endLine}`;

  const parts = [
    `Review this ${framework} file: ${chunk.file}`,
    chunk.isDiff ? `(Git diff hunk, focus on changed lines, ${lineInfo})` : `(${lineInfo})`,
    "",
    "```",
    chunk.content,
    "```",
  ];

  if (eslintSummary) {
    parts.push("", "ESLint findings for context:", eslintSummary);
  }

  return parts.join("\n");
}

export const RETRY_JSON_PROMPT =
  "Your previous response was not valid JSON. Return ONLY a valid JSON object matching the schema. No markdown, no explanation.";
