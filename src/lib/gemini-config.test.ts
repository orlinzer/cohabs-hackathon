import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  DEFAULT_GEMINI_EMBEDDING_MODEL,
  DEFAULT_GEMINI_PROPOSAL_MODEL,
  extractJsonObjectText,
  resolveGeminiConfig,
} from "./gemini-config.ts";

describe("resolveGeminiConfig", () => {
  it("treats missing, blank, or unsubstituted template placeholders as unconfigured", () => {
    for (const candidate of [undefined, "", "   ", "${GEMINI_API_KEY}"]) {
      const cfg = resolveGeminiConfig(
        candidate === undefined ? {} : { GEMINI_API_KEY: candidate },
      );
      assert.equal(cfg.apiKey, null);
      assert.equal(cfg.configured, false);
      assert.equal(cfg.proposalModel, DEFAULT_GEMINI_PROPOSAL_MODEL);
      assert.equal(cfg.embeddingModel, DEFAULT_GEMINI_EMBEDDING_MODEL);
      assert.deepEqual(cfg.proposalModels, [
        "gemini-2.5-flash",
        "gemini-2.5-flash-lite",
      ]);
      assert.deepEqual(cfg.embeddingModels, [
        "gemini-embedding-001",
        "text-embedding-004",
      ]);
    }
  });

  it("activates live Gemini config and honors custom model overrides cleanly", () => {
    const cfg = resolveGeminiConfig({
      GEMINI_API_KEY: "  demo-key-123  ",
      GEMINI_PROPOSAL_MODEL: "gemini-2.5-flash-lite",
      GEMINI_EMBEDDING_MODEL: "text-embedding-004",
    });
    assert.equal(cfg.apiKey, "demo-key-123");
    assert.equal(cfg.configured, true);
    assert.equal(cfg.proposalModel, "gemini-2.5-flash-lite");
    assert.equal(cfg.embeddingModel, "text-embedding-004");
    assert.deepEqual(cfg.proposalModels, [
      "gemini-2.5-flash-lite",
      "gemini-2.5-flash",
    ]);
    assert.deepEqual(cfg.embeddingModels, [
      "text-embedding-004",
      "gemini-embedding-001",
    ]);
  });
});

describe("extractJsonObjectText", () => {
  it("strips markdown json fences while keeping raw JSON intact", () => {
    const fencedJson = '```json\n{"proposals": []}\n```';
    assert.equal(extractJsonObjectText(fencedJson), '{"proposals": []}');

    const genericFence = '```\n{"proposals": [1]}\n```';
    assert.equal(extractJsonObjectText(genericFence), '{"proposals": [1]}');

    const plain = '  {"ok": true}  ';
    assert.equal(extractJsonObjectText(plain), '{"ok": true}');
  });
});
