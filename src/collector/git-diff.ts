import path from "node:path";
import simpleGit from "simple-git";
import type { AppConfig } from "../config/schema.js";
import type { CodeChunk } from "../types/review.js";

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

export interface DiffCollectionOptions {
  staged?: boolean;
  cwd?: string;
}

interface ParsedHunk {
  oldStart: number;
  newStart: number;
  lines: string[];
}

function isFrontendFile(filePath: string): boolean {
  return FRONTEND_EXTENSIONS.has(path.extname(filePath).toLowerCase());
}

function parseDiff(diffText: string): Map<string, ParsedHunk[]> {
  const fileHunks = new Map<string, ParsedHunk[]>();
  const lines = diffText.split("\n");
  let currentFile: string | null = null;
  let currentHunk: ParsedHunk | null = null;

  for (const line of lines) {
    if (line.startsWith("diff --git ")) {
      const match = line.match(/^diff --git a\/(.+?) b\/(.+)$/);
      if (match) {
        currentFile = match[2];
        if (!fileHunks.has(currentFile)) {
          fileHunks.set(currentFile, []);
        }
      }
      currentHunk = null;
      continue;
    }

    if (line.startsWith("+++ b/")) {
      currentFile = line.slice("+++ b/".length);
      if (!fileHunks.has(currentFile)) {
        fileHunks.set(currentFile, []);
      }
      continue;
    }

    if (line.startsWith("@@")) {
      const match = line.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
      if (match && currentFile) {
        currentHunk = {
          oldStart: Number(match[1]),
          newStart: Number(match[2]),
          lines: [],
        };
        fileHunks.get(currentFile)!.push(currentHunk);
      }
      continue;
    }

    if (currentHunk && (line.startsWith("+") || line.startsWith("-") || line.startsWith(" "))) {
      currentHunk.lines.push(line);
    }
  }

  return fileHunks;
}

function buildDiffContent(hunk: ParsedHunk, contextLines = 5): { content: string; startLine: number; endLine: number } {
  const addedLines: { lineNum: number; text: string }[] = [];
  let newLine = hunk.newStart;

  for (const line of hunk.lines) {
    if (line.startsWith("+")) {
      addedLines.push({ lineNum: newLine, text: line.slice(1) });
      newLine++;
    } else if (line.startsWith(" ")) {
      newLine++;
    } else if (line.startsWith("-")) {
      // removed line, don't advance new line
    }
  }

  if (addedLines.length === 0) {
    const allLines = hunk.lines.map((l) => l.slice(1));
    return {
      content: allLines.join("\n"),
      startLine: hunk.newStart,
      endLine: hunk.newStart + allLines.length - 1,
    };
  }

  const firstLine = Math.max(1, addedLines[0].lineNum - contextLines);
  const lastLine = addedLines[addedLines.length - 1].lineNum + contextLines;

  const content = [
    `// Diff hunk (lines ${firstLine}-${lastLine})`,
    ...hunk.lines.map((l) => l),
  ].join("\n");

  return {
    content,
    startLine: addedLines[0].lineNum,
    endLine: addedLines[addedLines.length - 1].lineNum,
  };
}

export async function collectDiffChunks(
  config: AppConfig,
  options: DiffCollectionOptions = {},
): Promise<CodeChunk[]> {
  const cwd = options.cwd ?? process.cwd();
  const git = simpleGit(cwd);

  const isRepo = await git.checkIsRepo();
  if (!isRepo) {
    throw new Error("Not a git repository. Remove --diff/--staged or run inside a git repo.");
  }

  const diffArgs = options.staged
    ? ["--cached", "--unified=5"]
    : ["--unified=5"];

  const diffText = await git.diff(diffArgs);
  if (!diffText.trim()) {
    return [];
  }

  const parsed = parseDiff(diffText);
  const chunks: CodeChunk[] = [];
  const maxBytes = config.review.maxFileSizeKB * 1024;

  for (const [file, hunks] of parsed) {
    if (!isFrontendFile(file)) continue;
    if (config.exclude.some((pattern) => matchGlob(pattern, file))) continue;

    for (const hunk of hunks) {
      const { content, startLine, endLine } = buildDiffContent(hunk);
      if (Buffer.byteLength(content, "utf-8") > maxBytes) {
        console.warn(`Skipping diff hunk in ${file}: exceeds size limit`);
        continue;
      }

      chunks.push({
        file,
        content,
        startLine,
        endLine,
        isDiff: true,
      });
    }
  }

  const maxFiles = config.review.maxFiles;
  return maxFiles ? chunks.slice(0, maxFiles) : chunks;
}

function matchGlob(pattern: string, filePath: string): boolean {
  const regex = new RegExp(
    "^" +
      pattern
        .replace(/\./g, "\\.")
        .replace(/\*\*/g, ".*")
        .replace(/\*/g, "[^/]*")
        .replace(/\?/g, ".") +
      "$",
  );
  return regex.test(filePath);
}
