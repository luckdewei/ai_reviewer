import fs from "node:fs/promises";
import path from "node:path";
import fg from "fast-glob";
import ignore from "ignore";
import type { AppConfig } from "../config/schema.js";

const FRONTEND_EXTENSIONS = new Set([
  ".ts",
  ".tsx",
  ".js",
  ".jsx",
  ".vue",
  ".svelte",
  ".css",
  ".scss",
]);

export interface CollectedFile {
  absolutePath: string;
  relativePath: string;
  content: string;
}

async function loadGitignore(cwd: string): Promise<ignore.Ignore> {
  const ig = ignore();
  ig.add(["node_modules/", "dist/", ".git/"]);

  const gitignorePath = path.join(cwd, ".gitignore");
  try {
    const content = await fs.readFile(gitignorePath, "utf-8");
    ig.add(content);
  } catch {
    // no .gitignore
  }

  return ig;
}

function isFrontendFile(filePath: string): boolean {
  return FRONTEND_EXTENSIONS.has(path.extname(filePath).toLowerCase());
}

export async function collectFiles(
  targets: string[],
  config: AppConfig,
  cwd: string = process.cwd(),
): Promise<CollectedFile[]> {
  const ig = await loadGitignore(cwd);
  const patterns =
    targets.length > 0
      ? targets.map((t) => path.resolve(cwd, t))
      : [cwd];

  const filePaths = new Set<string>();

  for (const pattern of patterns) {
    try {
      const stat = await fs.stat(pattern);
      if (stat.isFile()) {
        if (isFrontendFile(pattern)) {
          filePaths.add(pattern);
        }
        continue;
      }
    } catch {
      // treat as glob pattern
    }

    const globPatterns = config.include.map((inc) =>
      path.join(pattern, inc).replace(/\\/g, "/"),
    );

    const matches = await fg(globPatterns, {
      absolute: true,
      onlyFiles: true,
      dot: false,
      ignore: config.exclude,
    });

    for (const match of matches) {
      if (isFrontendFile(match)) {
        filePaths.add(match);
      }
    }
  }

  const filtered = [...filePaths].filter((filePath) => {
    const relative = path.relative(cwd, filePath).replace(/\\/g, "/");
    return !ig.ignores(relative);
  });

  const maxFiles = config.review.maxFiles;
  const selected = maxFiles ? filtered.slice(0, maxFiles) : filtered;

  const results: CollectedFile[] = [];
  const maxBytes = config.review.maxFileSizeKB * 1024;

  for (const absolutePath of selected) {
    const stat = await fs.stat(absolutePath);
    if (stat.size > maxBytes) {
      console.warn(
        `Skipping ${path.relative(cwd, absolutePath)}: exceeds ${config.review.maxFileSizeKB}KB limit`,
      );
      continue;
    }

    const content = await fs.readFile(absolutePath, "utf-8");
    results.push({
      absolutePath,
      relativePath: path.relative(cwd, absolutePath).replace(/\\/g, "/"),
      content,
    });
  }

  return results;
}
