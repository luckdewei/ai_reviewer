#!/usr/bin/env node
import { Command } from "commander";
import { runInit } from "./commands/init.js";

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

program.parse();
