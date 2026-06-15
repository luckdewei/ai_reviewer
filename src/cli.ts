#!/usr/bin/env node
import { Command } from "commander";
import { runInit } from "./commands/init.js";
import { runReview } from "./commands/review.js";

const program = new Command();

program
  .name("aireview")
  .description("AI-powered frontend code review CLI")
  .version("0.1.0");

program
  .command("init")
  .description("Create aireview.config.ts and .env.example")
  .option("-f, --force", "Overwrite existing files")
  .action(async (options: { force?: boolean }) => {
    await runInit({ force: options.force });
  });

program
  .argument("[paths...]", "Files or directories to review")
  .option("-c, --config <path>", "Path to config file")
  .option("--diff", "Review unstaged git changes")
  .option("--staged", "Review staged git changes")
  .option("-m, --model <model>", "LLM model name")
  .option("-f, --format <format>", "Output format: terminal, json, markdown")
  .option("-o, --output <path>", "Write report to file")
  .option("--fail-on <level>", "Exit with code 1 on issues: none, warning, error")
  .action(
    async (
      paths: string[],
      options: {
        config?: string;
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
        model: options.model,
        format: options.format,
        output: options.output,
        failOn: options.failOn,
      });
      process.exit(exitCode);
    },
  );

program.parse();
