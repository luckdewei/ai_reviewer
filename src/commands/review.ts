import fs from "node:fs/promises";
import path from "node:path";
import chalk from "chalk";
import pLimit from "p-limit";
import { collectFiles } from "../collector/files.js";
import { collectDiffChunks } from "../collector/git-diff.js";
import { loadConfig } from "../config/loader.js";
import type { AppConfig } from "../config/schema.js";
import { chunkAll, filesToChunks } from "../preprocessor/chunker.js";
import { getEslintSummaryForFile } from "../preprocessor/eslint-bridge.js";
import { aggregateResults, shouldFail } from "../report/aggregator.js";
import { formatJson } from "../report/formatters/json.js";
import { formatMarkdown } from "../report/formatters/markdown.js";
import { formatTerminal } from "../report/formatters/terminal.js";
import { LlmReviewer } from "../reviewer/llm-client.js";
import type { CodeChunk } from "../types/review.js";

export interface ReviewOptions {
  targets?: string[];
  diff?: boolean;
  staged?: boolean;
  configPath?: string;
  model?: string;
  format?: AppConfig["output"]["format"];
  failOn?: AppConfig["output"]["failOn"];
  output?: string;
  cwd?: string;
}

export async function runReview(options: ReviewOptions = {}): Promise<number> {
  const cwd = options.cwd ?? process.cwd();
  const startTime = Date.now();

  const config = await loadConfig(
    { configPath: options.configPath, cwd },
    {
      model: options.model,
      format: options.format,
      failOn: options.failOn,
    },
  );

  if (!config.llm.apiKey) {
    console.error(
      chalk.red("错误：未配置 API Key。请运行 `aireview init` 并设置 OPENAI_API_KEY。"),
    );
    return 1;
  }

  let chunks: CodeChunk[] = [];

  if (options.diff || options.staged) {
    chunks = await collectDiffChunks(config, {
      staged: options.staged,
      cwd,
    });
    if (chunks.length === 0) {
      console.log(chalk.green("没有需要审核的前端变更。"));
      return 0;
    }
  } else {
    const targets = options.targets ?? ["."];
    const files = await collectFiles(targets, config, cwd);
    if (files.length === 0) {
      console.log(chalk.yellow("未找到可审核的前端文件。"));
      return 0;
    }
    chunks = filesToChunks(files);
  }

  chunks = chunkAll(chunks, config);

  const fileCount = new Set(chunks.map((c) => c.file)).size;
  console.log(
    chalk.cyan(`正在审核 ${fileCount} 个文件中的 ${chunks.length} 个代码块...`),
  );

  const reviewer = new LlmReviewer(config);
  const limit = pLimit(config.review.concurrency);

  const results = await Promise.all(
    chunks.map((chunk) =>
      limit(async () => {
        process.stdout.write(chalk.gray(`  正在审核 ${chunk.file}...`));
        let eslintSummary: string | undefined;
        if (config.eslint.enabled) {
          eslintSummary = await getEslintSummaryForFile(chunk.file, cwd);
        }
        const result = await reviewer.reviewChunk(chunk, eslintSummary);
        process.stdout.write(chalk.gray(" 完成\n"));
        if (result.parseError) {
          console.warn(
            chalk.yellow(`  警告：${chunk.file} 响应解析失败：${result.parseError}`),
          );
        }
        return result;
      }),
    ),
  );

  const durationMs = Date.now() - startTime;
  const report = aggregateResults(results, config.llm.model, durationMs);

  const format = options.format ?? config.output.format;
  let output: string;

  switch (format) {
    case "json":
      output = formatJson(report);
      break;
    case "markdown":
      output = formatMarkdown(report);
      break;
    default:
      output = formatTerminal(report);
  }

  if (options.output) {
    await fs.writeFile(path.resolve(cwd, options.output), output, "utf-8");
    console.log(chalk.green(`报告已写入 ${options.output}`));
  } else {
    console.log(output);
  }

  const failOn = options.failOn ?? config.output.failOn;
  if (shouldFail(report, failOn)) {
    return 1;
  }

  return 0;
}
