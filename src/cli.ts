import { Command } from "commander";
import { runInit } from "./commands/init.js";
import { runReview } from "./commands/review.js";

const program = new Command();

program
  .name("aireview")
  .description("AI 驱动的前端代码审核 CLI")
  .version("0.1.0");

program
  .command("init")
  .description("生成 aireview.config.ts 和 .env.example")
  .option("-f, --force", "覆盖已存在的文件")
  .action(async (options: { force?: boolean }) => {
    await runInit({ force: options.force });
  });

program
  .argument("[paths...]", "要审核的文件或目录")
  .option("-c, --config <path>", "配置文件路径")
  .option("-p, --provider <provider>", "审核引擎：openai 或 cursor")
  .option("--diff", "审核未暂存的 Git 变更")
  .option("--staged", "审核已暂存的 Git 变更")
  .option("-m, --model <model>", "模型名称（OpenAI 或 Cursor）")
  .option("-f, --format <format>", "输出格式：terminal、json、markdown")
  .option("-o, --output <path>", "将报告写入文件")
  .option("--fail-on <level>", "发现问题时以退出码 1 结束：none、warning、error")
  .action(
    async (
      paths: string[],
      options: {
        config?: string;
        provider?: "openai" | "cursor";
        diff?: boolean;
        staged?: boolean;
        model?: string;
        format?: "terminal" | "json" | "markdown";
        output?: string;
        failOn?: "none" | "warning" | "error";
      },
    ) => {
      const exitCode = await runReview({
        targets: paths.length > 0 ? paths : undefined,
        diff: options.diff,
        staged: options.staged,
        configPath: options.config,
        provider: options.provider,
        model: options.model,
        format: options.format,
        output: options.output,
        failOn: options.failOn,
      });
      process.exit(exitCode);
    },
  );

program.parse();
