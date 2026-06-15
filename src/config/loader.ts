import { cosmiconfig } from "cosmiconfig";
import { config as loadDotenv } from "dotenv";
import path from "node:path";
import { configSchema, type AppConfig, type Provider } from "./schema.js";

const MODULE_NAME = "aireview";

export interface LoadConfigOptions {
  configPath?: string;
  cwd?: string;
}

export interface CliOverrides {
  provider?: Provider;
  model?: string;
  format?: AppConfig["output"]["format"];
  failOn?: AppConfig["output"]["failOn"];
}

function applyEnvDefaults(raw: Record<string, unknown>): Record<string, unknown> {
  const llm = (raw.llm as Record<string, unknown> | undefined) ?? {};
  const cursor = (raw.cursor as Record<string, unknown> | undefined) ?? {};

  return {
    ...raw,
    provider:
      (raw.provider as Provider | undefined) ||
      (process.env.AIREVIEW_PROVIDER as Provider | undefined) ||
      "openai",
    llm: {
      ...llm,
      apiKey:
        (llm.apiKey as string | undefined) ||
        process.env.OPENAI_API_KEY ||
        process.env.AIREVIEW_API_KEY ||
        "",
      baseURL:
        (llm.baseURL as string | undefined) ||
        process.env.OPENAI_BASE_URL ||
        process.env.AIREVIEW_BASE_URL,
      model:
        (llm.model as string | undefined) ||
        process.env.AIREVIEW_MODEL ||
        "gpt-4o-mini",
    },
    cursor: {
      ...cursor,
      apiKey:
        (cursor.apiKey as string | undefined) ||
        process.env.CURSOR_API_KEY ||
        process.env.AIREVIEW_CURSOR_API_KEY ||
        "",
      model:
        (cursor.model as string | undefined) ||
        process.env.AIREVIEW_CURSOR_MODEL ||
        "composer-2.5",
      runtime:
        (cursor.runtime as "local" | "cloud" | undefined) ||
        (process.env.AIREVIEW_CURSOR_RUNTIME as "local" | "cloud" | undefined) ||
        "local",
      repository:
        (cursor.repository as string | undefined) ||
        process.env.AIREVIEW_CURSOR_REPOSITORY,
    },
  };
}

export async function loadConfig(
  options: LoadConfigOptions = {},
  overrides: CliOverrides = {},
): Promise<AppConfig> {
  const cwd = options.cwd ?? process.cwd();
  loadDotenv({ path: path.join(cwd, ".env") });

  let raw: Record<string, unknown> = {};

  if (options.configPath) {
    const explorer = cosmiconfig(MODULE_NAME, {
      searchPlaces: [],
    });
    const result = await explorer.load(options.configPath);
    if (!result?.config) {
      throw new Error(`配置文件未找到或无效：${options.configPath}`);
    }
    raw = result.config as Record<string, unknown>;
  } else {
    const explorer = cosmiconfig(MODULE_NAME, {
      searchPlaces: [
        "package.json",
        ".aireviewrc",
        ".aireviewrc.json",
        ".aireviewrc.yaml",
        ".aireviewrc.yml",
        "aireview.config.js",
        "aireview.config.cjs",
        "aireview.config.mjs",
        "aireview.config.ts",
        ".config/aireview.config.js",
        ".config/aireview.config.ts",
      ],
    });
    const result = await explorer.search(cwd);
    raw = (result?.config as Record<string, unknown>) ?? {};
  }

  const withEnv = applyEnvDefaults(raw);

  if (overrides.provider) {
    withEnv.provider = overrides.provider;
  }
  if (overrides.model) {
    if (withEnv.provider === "cursor") {
      withEnv.cursor = { ...(withEnv.cursor as object), model: overrides.model };
    } else {
      withEnv.llm = { ...(withEnv.llm as object), model: overrides.model };
    }
  }
  if (overrides.format || overrides.failOn) {
    withEnv.output = {
      ...((withEnv.output as object) ?? {}),
      ...(overrides.format ? { format: overrides.format } : {}),
      ...(overrides.failOn ? { failOn: overrides.failOn } : {}),
    };
  }

  const parsed = configSchema.safeParse(withEnv);
  if (!parsed.success) {
    const messages = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("\n");
    throw new Error(`配置无效：\n${messages}`);
  }

  return parsed.data;
}
