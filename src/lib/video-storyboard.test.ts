import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  buildGeminiTtsPrompt,
  computeSceneTiming,
  parsePcmMimeRate,
  validateVideoStoryboard,
} from "./video-storyboard.ts";

test("data/VIDEO_STORYBOARD.json validates cleanly and excludes /pitch", () => {
  const storyboardPath = path.resolve(
    process.cwd(),
    "data/VIDEO_STORYBOARD.json",
  );
  const raw = JSON.parse(fs.readFileSync(storyboardPath, "utf8"));
  const storyboard = validateVideoStoryboard(raw);

  assert.equal(storyboard.scenes.length, 7);
  assert.equal(storyboard.width, 1920);
  assert.equal(storyboard.height, 1080);
  assert.equal(storyboard.fps, 30);
  for (const scene of storyboard.scenes) {
    assert.ok(scene.route !== "/pitch");
    assert.ok(!scene.route.startsWith("/pitch/"));
    assert.ok(scene.captionHeadline.length > 0);
    assert.ok(scene.voiceover.length > 20);
  }
});

test("validateVideoStoryboard rejects /pitch routes and missing narration", () => {
  const base = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), "data/VIDEO_STORYBOARD.json"),
      "utf8",
    ),
  );
  const withPitch = structuredClone(base);
  withPitch.scenes[0].route = "/pitch";
  assert.throws(() => validateVideoStoryboard(withPitch), /forbidden/i);

  const emptyVoiceover = structuredClone(base);
  emptyVoiceover.scenes[1].voiceover = "   ";
  assert.throws(
    () => validateVideoStoryboard(emptyVoiceover),
    /non-empty/i,
  );
});

test("computeSceneTiming pads shorter videos and gently speeds up longer videos", () => {
  const padded = computeSceneTiming(12.5, 9.0);
  assert.equal(padded.targetDurationSec, 12.5);
  assert.equal(padded.speedFactor, 1);
  assert.equal(padded.padTailSec, 3.5);

  const spedUp = computeSceneTiming(10.0, 11.5);
  assert.equal(spedUp.targetDurationSec, 10.0);
  assert.equal(spedUp.speedFactor, 1.15);
  assert.equal(spedUp.padTailSec, 0);

  const capped = computeSceneTiming(10.0, 20.0);
  assert.equal(capped.speedFactor, 1.25);
});

test("parsePcmMimeRate and buildGeminiTtsPrompt behave safely", () => {
  assert.equal(parsePcmMimeRate("audio/L16;codec=pcm;rate=24000"), 24000);
  assert.equal(parsePcmMimeRate("audio/pcm;rate=16000"), 16000);
  assert.equal(parsePcmMimeRate(undefined), 24000);

  const prompt = buildGeminiTtsPrompt("Hello Cohabs resident!");
  assert.match(prompt, /Hello Cohabs resident!/);
  assert.throws(() => buildGeminiTtsPrompt("   "), /empty/);
});
