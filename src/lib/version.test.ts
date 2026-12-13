import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import {
  buildVersionPayload,
  parseVersionText,
  readAppVersion,
} from "./version.ts";

describe("version helper and /api/version payload", () => {
  it("normalizes whitespace and optional leading v prefix cleanly", () => {
    assert.equal(parseVersionText(" 0.16.0\n"), "0.16.0");
    assert.equal(parseVersionText("v0.16.0"), "0.16.0");
    assert.equal(parseVersionText("V1.2.3-rc.1"), "1.2.3-rc.1");
    assert.equal(parseVersionText("   "), "0.0.0");
  });

  it("reads VERSION.txt in sync with package.json", () => {
    const expectedVersion = readFileSync(
      path.join(process.cwd(), "VERSION.txt"),
      "utf8",
    ).trim();
    const resolved = readAppVersion(process.cwd());
    const pkg = JSON.parse(
      readFileSync(path.join(process.cwd(), "package.json"), "utf8"),
    ) as { version: string };

    assert.match(expectedVersion, /^\d+\.\d+\.\d+/);
    assert.equal(resolved.source, "VERSION.txt");
    assert.equal(resolved.version, expectedVersion);
    assert.equal(resolved.version, pkg.version);
  });

  it("builds structured /api/version payload with non-secret AI status and optional commit SHA", () => {
    const expectedVersion = readFileSync(
      path.join(process.cwd(), "VERSION.txt"),
      "utf8",
    ).trim();

    const withShaAndKey = buildVersionPayload({
      rootDir: process.cwd(),
      env: {
        NODE_ENV: "production",
        COMMIT_SHA: "abc1234",
        GEMINI_API_KEY: "super-secret-value",
      },
    });
    assert.deepEqual(withShaAndKey, {
      name: "cohabs-hackathon",
      version: expectedVersion,
      tag: `v${expectedVersion}`,
      source: "VERSION.txt",
      commitSha: "abc1234",
      environment: "production",
      ai: {
        provider: "gemini",
        configured: true,
        proposalModel: "gemini-2.5-flash",
        embeddingModel: "gemini-embedding-001",
      },
    });
    assert.equal(JSON.stringify(withShaAndKey).includes("super-secret-value"), false);

    const withoutKey = buildVersionPayload({
      rootDir: process.cwd(),
      env: { NODE_ENV: "test", GEMINI_API_KEY: "${GEMINI_API_KEY}" },
    });
    assert.equal(withoutKey.commitSha, null);
    assert.equal(withoutKey.environment, "test");
    assert.equal(withoutKey.ai.configured, false);
  });
});
