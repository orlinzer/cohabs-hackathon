import { readFileSync } from "node:fs";
import path from "node:path";
import { resolveGeminiConfig } from "./gemini-config.ts";

export type VersionSource = "VERSION.txt" | "package.json" | "unknown";

export interface AppVersionPayload {
  name: string;
  version: string;
  tag: string;
  source: VersionSource;
  commitSha: string | null;
  environment: string;
  ai: {
    provider: "gemini";
    configured: boolean;
    proposalModel: string;
    embeddingModel: string;
  };
}

/**
 * Normalizes a raw version string by trimming whitespace and removing an optional leading `v`.
 */
export function parseVersionText(raw: string): string {
  const trimmed = raw.trim().replace(/^v/i, "");
  return trimmed.length > 0 ? trimmed : "0.0.0";
}

/**
 * Reads the deployed application version from `VERSION.txt`, falling back to `package.json`.
 */
export function readAppVersion(rootDir: string = process.cwd()): {
  version: string;
  source: VersionSource;
} {
  try {
    const rawVersion = readFileSync(path.join(rootDir, "VERSION.txt"), "utf8");
    const parsed = rawVersion.trim();
    if (parsed.length > 0) {
      return {
        version: parseVersionText(parsed),
        source: "VERSION.txt",
      };
    }
  } catch {
    // Fall through to package.json when VERSION.txt is absent.
  }

  try {
    const rawPkg = readFileSync(path.join(rootDir, "package.json"), "utf8");
    const parsedPkg = JSON.parse(rawPkg) as { version?: unknown };
    if (
      typeof parsedPkg.version === "string" &&
      parsedPkg.version.trim().length > 0
    ) {
      return {
        version: parseVersionText(parsedPkg.version),
        source: "package.json",
      };
    }
  } catch {
    // Fall through cleanly when package.json cannot be read.
  }

  return { version: "0.0.0", source: "unknown" };
}

/**
 * Builds the public `/api/version` JSON payload for checking deployed releases.
 */
export function buildVersionPayload(options?: {
  rootDir?: string;
  env?: Record<string, string | undefined>;
}): AppVersionPayload {
  const { version, source } = readAppVersion(options?.rootDir);
  const env = options?.env ?? process.env;
  const commitSha =
    (env.COMMIT_SHA || env.GITHUB_SHA || env.SOURCE_COMMIT || "").trim() ||
    null;

  const gemini = resolveGeminiConfig(env);

  return {
    name: "cohabs-hackathon",
    version,
    tag: `v${version}`,
    source,
    commitSha,
    environment: env.NODE_ENV ?? "development",
    ai: {
      provider: "gemini",
      configured: gemini.configured,
      proposalModel: gemini.proposalModel,
      embeddingModel: gemini.embeddingModel,
    },
  };
}
