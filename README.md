# aireview

AI 驱动的前端代码审核 CLI。扫描 React/Vue/Svelte/TypeScript/CSS 代码，通过 OpenAI 兼容 API 获取结构化审核反馈。

## 功能特性

- 审核目录、指定文件或 Git 变更（`--diff` / `--staged`）
- 支持 OpenAI 兼容 API（GPT、DeepSeek、通义千问等）
- 支持 **Cursor Agent SDK**（本地或云端 Agent 审核）
- 结构化问题输出：严重程度、分类、行号、修复建议
- 多种输出格式：终端、JSON、Markdown
- CI 友好：`--fail-on` 退出码控制
- 通过 `aireview.config.ts` 灵活配置

## 安装

本节用于**在本机安装 aireview CLI**（只需做一次）。安装完成后，可在任意前端项目的终端里像运行 `claude` 一样使用 `aireview` 命令。

```bash
git clone https://github.com/luckdewei/ai_reviewer.git
cd ai_reviewer
npm install
npm run build
npm link   # 全局注册 aireview 命令
```

验证安装：

```bash
aireview --help
```

## 在现有项目中使用

`aireview` 是终端 CLI 工具，**不需要把本仓库代码拷进你的项目**。进入任意前端项目目录，在终端执行命令即可。

### 与 Claude Code 的区别

| | Claude Code | aireview |
|---|---|---|
| 定位 | 交互式 AI 编程助手 | 专注**代码审核**的 CLI |
| 能力 | 改代码、跑命令、多轮对话 | 扫描代码 / Git diff，输出结构化审核报告 |
| 典型命令 | `claude` | `aireview .` 或 `aireview --diff` |

两者可以配合使用：开发时用 Claude Code / Cursor 写代码，提交前用 `aireview --diff` 做审核。

### 第一步：在项目里初始化配置

```bash
cd /path/to/your-frontend-project   # 进入你的 React/Vue 等项目

aireview init                         # 生成 aireview.config.ts 和 .env.example
cp .env.example .env                  # 复制环境变量模板
```

编辑 `.env`，填入 API Key（二选一）：

```bash
# OpenAI 兼容 API（默认模式）
OPENAI_API_KEY=sk-...
# OPENAI_BASE_URL=https://api.deepseek.com   # 使用 DeepSeek 等时取消注释

# 或使用 Cursor Agent
# CURSOR_API_KEY=cursor_...
```

> 请将 `.env` 加入目标项目的 `.gitignore`，不要提交到仓库。可将 `.env.example` 提交供团队参考。

按需调整 `aireview.config.ts`（可选）：

```typescript
export default {
  provider: "openai", // 或 "cursor"
  exclude: [
    "**/dist/**",
    "**/node_modules/**",
    "**/*.test.*",    // 按项目需要增减
  ],
  review: {
    language: "zh",
    maxFileSizeKB: 100,
  },
};
```

### 第二步：在项目终端运行审核

与 Claude Code 一样，**在项目根目录打开终端**执行：

```bash
# 审核整个项目（首次或大范围检查）
aireview .

# 只审核本次未提交的改动（日常推荐，省 token）
aireview --diff

# 只审核某个文件
aireview src/components/Button.tsx

# 审核已暂存变更（适合 commit 前）
aireview --staged

# 使用 Cursor Agent 深度审核
aireview . --provider cursor

# 导出 Markdown 报告给团队 review
aireview --diff --format markdown --output review.md
```

### 第三步：接入项目工作流（推荐）

在目标项目的 `package.json` 中添加脚本：

```json
{
  "scripts": {
    "review": "aireview .",
    "review:diff": "aireview --diff",
    "review:staged": "aireview --staged --fail-on error"
  }
}
```

日常使用：

```bash
npm run review:diff        # 审改变更
npm run review:staged      # 提交前检查，有 error 时退出码为 1
```

#### Git pre-commit 钩子（husky）

```bash
# 在目标项目中安装 husky
npm install -D husky
npx husky init
```

创建 `.husky/pre-commit`：

```bash
#!/bin/sh
aireview --staged --fail-on error
```

提交时自动审核暂存区的前端代码，发现 error 级问题会阻止提交。

#### CI 集成（GitHub Actions 示例）

在目标项目的 `.github/workflows/review.yml`：

```yaml
name: AI Code Review

on:
  pull_request:
    branches: [main]

jobs:
  review:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0   # 需要完整历史以对比 base 分支

      - uses: actions/setup-node@v4
        with:
          node-version: 20

      - name: Install aireview
        run: |
          git clone https://github.com/luckdewei/ai_reviewer.git /tmp/aireview
          cd /tmp/aireview && npm ci && npm run build && npm link

      - name: Review changed frontend files
        env:
          OPENAI_API_KEY: ${{ secrets.OPENAI_API_KEY }}
        run: |
          FILES=$(git diff --name-only origin/${{ github.base_ref }}...HEAD \
            | grep -E '\.(tsx?|jsx?|vue|svelte|css|scss)$' || true)
          if [ -n "$FILES" ]; then
            echo "$FILES" | xargs aireview --fail-on error
          else
            echo "No frontend files changed."
          fi
```

在 GitHub 仓库 Settings → Secrets 中配置 `OPENAI_API_KEY`（或 `CURSOR_API_KEY` 并加 `--provider cursor`）。

### 使用建议

1. **日常开发优先用 `--diff`**，只审改动文件，速度快、成本低。
2. **整仓审核**（`aireview .`）适合发版前或新项目首次接入时使用。
3. **团队共享配置**：将 `aireview.config.ts` 提交到项目仓库，`.env` 由各自本地配置。
4. **与 ESLint 配合**：在配置中开启 `eslint.enabled: true`，可将 ESLint 结果作为 AI 审核的参考上下文。

## 快速开始（本仓库开发）

若你在 **ai_reviewer 仓库本身**进行开发调试，使用以下命令：

```bash
# 1. 生成配置文件
node dist/cli.js init

# 2. 设置 API Key
cp .env.example .env

# 3. 审核
node dist/cli.js .

# 4. 仅审核 Git 变更
node dist/cli.js --diff

# 5. 使用 Cursor Agent
node dist/cli.js . --provider cursor
```

## 审核引擎

### OpenAI 兼容 API（默认）

```bash
aireview .                           # 使用配置中的 openai provider
aireview . --model deepseek-chat     # 指定模型
```

### Cursor Agent

通过 [@cursor/sdk](https://cursor.com/docs/sdk/typescript) 调用 Cursor Agent 进行深度代码审核。

```bash
# 本地 Agent（在项目目录运行，需 CURSOR_API_KEY）
aireview . --provider cursor

# 指定 Cursor 模型
aireview . --provider cursor --model composer-2.5

# 云端 Agent（需在配置中设置 repository）
aireview . --provider cursor --config aireview.config.ts
```

配置示例：

```typescript
export default {
  provider: "cursor",
  cursor: {
    apiKey: process.env.CURSOR_API_KEY,
    model: "composer-2.5",
    runtime: "local", // local | cloud
    // 云端模式：
    // runtime: "cloud",
    // repository: "https://github.com/org/repo",
    // startingRef: "main",
    mode: "agent",
  },
};
```

获取 API Key：[Cursor Dashboard → Integrations](https://cursor.com/dashboard/integrations)

> 注意：Cursor 本地 Agent 默认串行审核（避免并发冲突），云端模式可配置更高并发。

## 使用方式

```bash
# 审核当前目录
aireview .

# 审核指定文件
aireview src/components/Button.tsx

# 审核未暂存的 Git 变更
aireview --diff

# 审核已暂存变更
aireview --staged

# 指定模型（以 DeepSeek 为例）
aireview . --model deepseek-chat

# 导出 Markdown 报告
aireview . --format markdown --output report.md

# CI 模式：发现 error 级问题时以退出码 1 结束
aireview --staged --fail-on error
```

## 配置说明

将 `aireview.config.example.ts` 复制为 `aireview.config.ts`，或运行 `aireview init`。

```typescript
export default {
  provider: "openai", // openai | cursor
  include: ["**/*.{ts,tsx,js,jsx,vue,svelte,css,scss}"],
  exclude: ["**/dist/**", "**/node_modules/**"],
  llm: {
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL, // 例如 https://api.deepseek.com
    model: "gpt-4o-mini",
  },
  cursor: {
    apiKey: process.env.CURSOR_API_KEY,
    model: "composer-2.5",
    runtime: "local", // local | cloud
  },
  review: {
    language: "zh",        // 报告语言：zh | en
    chunkSizeTokens: 6000, // 大文件分块阈值
    concurrency: 3,        // 并发 LLM 请求数
  },
  output: {
    format: "terminal",
    failOn: "error",       // none | warning | error
  },
  eslint: {
    enabled: false,        // 将 ESLint 结果作为上下文注入
  },
};
```

### 环境变量

| 变量 | 说明 |
|------|------|
| `OPENAI_API_KEY` | LLM 服务商 API Key（openai 模式） |
| `OPENAI_BASE_URL` | 自定义 API 地址（DeepSeek 等） |
| `CURSOR_API_KEY` | Cursor Agent API Key（cursor 模式） |
| `AIREVIEW_PROVIDER` | 覆盖审核引擎：`openai` 或 `cursor` |
| `AIREVIEW_CURSOR_MODEL` | 覆盖 Cursor 模型 |
| `AIREVIEW_CURSOR_REPOSITORY` | 云端模式仓库 URL |
| `AIREVIEW_API_KEY` | 备用 API Key 环境变量 |
| `AIREVIEW_BASE_URL` | 备用 API 地址环境变量 |
| `AIREVIEW_MODEL` | 覆盖默认模型 |

## 审核分类

- **accessibility** — 语义化 HTML、alt 文本、ARIA、键盘导航
- **performance** — 重复渲染、虚拟列表、懒加载、bundle 体积
- **security** — XSS、dangerouslySetInnerHTML、密钥泄露
- **maintainability** — 组件设计、重复逻辑、命名规范
- **best-practice** — Hooks 规则、副作用、框架最佳实践
- **typescript** — any 滥用、类型缺失、不安全断言

## 开发

```bash
npm run build        # 构建 CLI
npm test             # 运行测试
npm run dev          # 监听模式
```

## 项目结构

```
src/
├── cli.ts              # CLI 入口
├── commands/           # init、review 命令
├── config/             # 配置 schema 与加载
├── collector/          # 文件收集、Git diff 解析
├── preprocessor/       # 分块、ESLint 桥接
├── reviewer/           # LLM 客户端、Prompt、解析器
├── report/             # 聚合与格式化输出
└── types/              # 共享类型定义
```

## 许可证

MIT
