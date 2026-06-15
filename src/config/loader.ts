import { cosmiconfig } from "cosmiconfig";
import { config as loadDotenv } from "dotenv";
import path from "node:path";
import { configSchema, type AppConfig } from "./schema.js";

const MODULE_NAME = "aireview";

export interface LoadConfigOptions {
  configPath?: string;
  cwd?: string;
}

export interface CliOverrides {
  model?: string;
  format?: AppConfig["output"]["format"];
  failOn?: AppConfig["output"]["failOn"];
}

function applyEnvDefaults(raw: Record<string, unknown>): Record<string, unknown> {
  const llm = (raw.llm as Record<string, unknown> | undefined) ?? {};
  return {
    ...raw,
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
      throw new Error(`Config file not found or invalid: ${options.configPath}`);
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

  if (overrides.model) {
    withEnv.llm = { ...(withEnv.llm as object), model: overrides.model };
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
    throw new Error(`Invalid configuration:\n${messages}`);
  }

  return parsed.data;
}
