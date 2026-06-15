import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";

const execFileAsync = promisify(execFile);

export async function getEslintSummary(
  filePath: string,
  cwd: string,
): Promise<string | undefined> {
  try {
    const { stdout } = await execFileAsync(
      "npx",
      ["eslint", "--format", "json", filePath],
      { cwd, timeout: 30_000 },
    );

    const results = JSON.parse(stdout) as {
      filePath: string;
      messages: {
        line: number;
        message: string;
        ruleId: string | null;
        severity: number;
      }[];
    }[];

    const messages = results.flatMap((r) => r.messages);
    if (messages.length === 0) return undefined;

    return messages
      .slice(0, 20)
      .map(
        (m) =>
          `L${m.line} [${m.severity === 2 ? "error" : "warn"}] ${m.ruleId ?? "unknown"}: ${m.message}`,
      )
      .join("\n");
  } catch {
    return undefined;
  }
}

export async function getEslintSummaryForFile(
  relativePath: string,
  cwd: string,
): Promise<string | undefined> {
  const absolutePath = path.resolve(cwd, relativePath);
  return getEslintSummary(absolutePath, cwd);
}
