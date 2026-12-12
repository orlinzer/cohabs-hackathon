export const DEFAULT_GEMINI_PROPOSAL_MODEL = "gemini-2.5-flash";
export const DEFAULT_GEMINI_EMBEDDING_MODEL = "gemini-embedding-001";

export interface GeminiRuntimeConfig {
  apiKey: string | null;
  configured: boolean;
  proposalModel: string;
  embeddingModel: string;
  proposalModels: string[];
  embeddingModels: string[];
}

/**
 * Resolves live Gemini runtime settings and ordered fallback models.
 * Unset values or unsubstituted `${...}` template strings resolve as unconfigured.
 */
export function resolveGeminiConfig(
  env: Record<string, string | undefined> = process.env,
): GeminiRuntimeConfig {
  const rawKey = env.GEMINI_API_KEY?.trim() ?? "";
  const isTemplatePlaceholder = rawKey.startsWith("${") && rawKey.endsWith("}");
  const apiKey = rawKey.length > 0 && !isTemplatePlaceholder ? rawKey : null;

  const proposalModel =
    env.GEMINI_PROPOSAL_MODEL?.trim() || DEFAULT_GEMINI_PROPOSAL_MODEL;
  const embeddingModel =
    env.GEMINI_EMBEDDING_MODEL?.trim() || DEFAULT_GEMINI_EMBEDDING_MODEL;

  const proposalModels = Array.from(
    new Set([proposalModel, "gemini-2.5-flash", "gemini-2.5-flash-lite"]),
  );
  const embeddingModels = Array.from(
    new Set([embeddingModel, "gemini-embedding-001", "text-embedding-004"]),
  );

  return {
    apiKey,
    configured: apiKey !== null,
    proposalModel,
    embeddingModel,
    proposalModels,
    embeddingModels,
  };
}

/**
 * Strips optional markdown code fences around a JSON response before `JSON.parse`.
 */
export function extractJsonObjectText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced && typeof fenced[1] === "string") {
    return fenced[1].trim();
  }
  return trimmed;
}
