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

```bash
npm install
npm run build
npm link   # 可选：全局安装 aireview 命令
```

## 快速开始

```bash
# 1. 生成配置文件
node dist/cli.js init

# 2. 设置 API Key
cp .env.example .env
# 编辑 .env，填入 OPENAI_API_KEY

# 3. 审核项目
node dist/cli.js .

# 4. 仅审核 Git 变更
node dist/cli.js --diff

# 5. 审核已暂存变更（适合 pre-commit）
node dist/cli.js --staged --fail-on error

# 6. 使用 Cursor Agent 审核（本地）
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
