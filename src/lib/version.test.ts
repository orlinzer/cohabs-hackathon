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
    assert.equal(parseVersionText(" 0.14.0\n"), "0.14.0");
    assert.equal(parseVersionText("v0.14.0"), "0.14.0");
    assert.equal(parseVersionText("V1.2.3-rc.1"), "1.2.3-rc.1");
    assert.equal(parseVersionText("   "), "0.0.0");
  });

  it("reads VERSION.txt in sync with package.json", () => {
    const resolved = readAppVersion(process.cwd());
    const pkg = JSON.parse(
      readFileSync(path.join(process.cwd(), "package.json"), "utf8"),
    ) as { version: string };

    assert.equal(resolved.source, "VERSION.txt");
    assert.equal(resolved.version, "0.14.0");
    assert.equal(resolved.version, pkg.version);
  });

  it("builds structured /api/version payload with optional commit SHA", () => {
    const withSha = buildVersionPayload({
      rootDir: process.cwd(),
      env: {
        NODE_ENV: "production",
        COMMIT_SHA: "abc1234",
      },
    });
    assert.deepEqual(withSha, {
      name: "cohabs-hackathon",
      version: "0.14.0",
      tag: "v0.14.0",
      source: "VERSION.txt",
      commitSha: "abc1234",
      environment: "production",
    });

    const withoutSha = buildVersionPayload({
      rootDir: process.cwd(),
      env: { NODE_ENV: "test" },
    });
    assert.equal(withoutSha.commitSha, null);
    assert.equal(withoutSha.environment, "test");
  });
});
