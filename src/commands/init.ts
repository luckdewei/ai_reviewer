import fs from "node:fs/promises";
import path from "node:path";
import chalk from "chalk";
import { defaultConfigTemplate, envExampleTemplate } from "../config/schema.js";

export interface InitOptions {
  cwd?: string;
  force?: boolean;
}

export async function runInit(options: InitOptions = {}): Promise<void> {
  const cwd = options.cwd ?? process.cwd();
  const configPath = path.join(cwd, "aireview.config.ts");
  const envPath = path.join(cwd, ".env.example");

  const configExists = await fileExists(configPath);
  if (configExists && !options.force) {
    console.log(chalk.yellow(`Config already exists: ${configPath}`));
    console.log(chalk.gray("Use --force to overwrite."));
    return;
  }

  await fs.writeFile(configPath, defaultConfigTemplate, "utf-8");
  console.log(chalk.green(`Created ${configPath}`));

  const envExists = await fileExists(envPath);
  if (!envExists || options.force) {
    await fs.writeFile(envPath, envExampleTemplate, "utf-8");
    console.log(chalk.green(`Created ${envPath}`));
  }

  console.log();
  console.log(chalk.cyan("Next steps:"));
  console.log(`  1. Copy .env.example to .env and set OPENAI_API_KEY`);
  console.log(`  2. Run: ${chalk.bold("aireview .")} to review your project`);
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}
