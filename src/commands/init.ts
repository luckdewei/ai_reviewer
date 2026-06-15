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
    console.log(chalk.yellow(`配置文件已存在：${configPath}`));
    console.log(chalk.gray("使用 --force 可覆盖配置文件。"));
  } else {
    await fs.writeFile(configPath, defaultConfigTemplate, "utf-8");
    console.log(chalk.green(`已创建 ${configPath}`));
  }

  const envExists = await fileExists(envPath);
  if (!envExists || options.force) {
    await fs.writeFile(envPath, envExampleTemplate, "utf-8");
    console.log(chalk.green(`已创建 ${envPath}`));
  } else {
    console.log(chalk.gray(`.env.example 已存在，跳过。`));
  }

  console.log();
  console.log(chalk.cyan("后续步骤："));
  console.log(`  1. 将 .env.example 复制为 .env，并设置 OPENAI_API_KEY`);
  console.log(`  2. 运行：${chalk.bold("aireview .")} 开始审核项目`);
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}
