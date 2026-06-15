# aireview

AI-powered frontend code review CLI. Scan your React/Vue/Svelte/TypeScript/CSS code and get structured review feedback via OpenAI-compatible APIs.

## Features

- Review directories, specific files, or Git changes (`--diff` / `--staged`)
- OpenAI-compatible API support (GPT, DeepSeek, Qwen, etc.)
- Structured issues with severity, category, line numbers, and fix suggestions
- Output formats: terminal, JSON, Markdown
- CI-friendly `--fail-on` exit codes
- Configurable via `aireview.config.ts`

## Installation

```bash
npm install
npm run build
npm link   # optional: install globally as `aireview`
```

## Quick Start

```bash
# 1. Generate config files
node dist/cli.js init

# 2. Set your API key
cp .env.example .env
# Edit .env and set OPENAI_API_KEY

# 3. Review your project
node dist/cli.js .

# 4. Review only git changes
node dist/cli.js --diff

# 5. Review staged changes (pre-commit)
node dist/cli.js --staged --fail-on error
```

## Usage

```bash
# Review current directory
aireview .

# Review specific files
aireview src/components/Button.tsx

# Review unstaged git changes
aireview --diff

# Review staged changes
aireview --staged

# Use a specific model (DeepSeek example)
aireview . --model deepseek-chat

# Export Markdown report
aireview . --format markdown --output report.md

# CI mode: exit 1 when errors found
aireview --staged --fail-on error
```

## Configuration

Copy `aireview.config.example.ts` to `aireview.config.ts` or run `aireview init`.

```typescript
export default {
  include: ["**/*.{ts,tsx,js,jsx,vue,svelte,css,scss}"],
  exclude: ["**/dist/**", "**/node_modules/**"],
  llm: {
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL, // e.g. https://api.deepseek.com
    model: "gpt-4o-mini",
  },
  review: {
    language: "zh",        // Report language: zh | en
    chunkSizeTokens: 6000, // Split large files
    concurrency: 3,        // Parallel LLM requests
  },
  output: {
    format: "terminal",
    failOn: "error",       // none | warning | error
  },
  eslint: {
    enabled: false,        // Inject ESLint results as context
  },
};
```

### Environment Variables

| Variable | Description |
|----------|-------------|
| `OPENAI_API_KEY` | API key for LLM provider |
| `OPENAI_BASE_URL` | Custom API base URL (DeepSeek, etc.) |
| `AIREVIEW_API_KEY` | Alternative API key env var |
| `AIREVIEW_BASE_URL` | Alternative base URL env var |
| `AIREVIEW_MODEL` | Override default model |

## Review Categories

- **accessibility** — semantic HTML, alt text, ARIA, keyboard navigation
- **performance** — re-renders, virtualization, lazy loading, bundle size
- **security** — XSS, dangerouslySetInnerHTML, exposed secrets
- **maintainability** — component design, duplication, naming
- **best-practice** — hooks rules, side effects, framework patterns
- **typescript** — any abuse, missing types, unsafe assertions

## Development

```bash
npm run build        # Build CLI
npm test             # Run tests
npm run dev          # Watch mode
```

## Project Structure

```
src/
├── cli.ts              # CLI entry
├── commands/           # init, review commands
├── config/             # schema, loader
├── collector/          # file glob, git diff
├── preprocessor/       # chunker, eslint bridge
├── reviewer/           # LLM client, prompts, parser
├── report/             # aggregator, formatters
└── types/              # shared types
```

## License

MIT
