import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  buildGeminiTtsPrompt,
  calibrateSceneDurations,
  computeDiagramCueSchedule,
  computeSceneTiming,
  extractMockDataCounts,
  parsePcmMimeRate,
  resolveStoryboardTemplates,
  validateVideoStoryboard,
} from "./video-storyboard.ts";

test("data/VIDEO_STORYBOARD.json validates cleanly, runs 9 scenes (~2:30), excludes /pitch and Gemini copy", () => {
  const storyboardPath = path.resolve(
    process.cwd(),
    "data/VIDEO_STORYBOARD.json",
  );
  const raw = JSON.parse(fs.readFileSync(storyboardPath, "utf8"));
  const storyboard = validateVideoStoryboard(raw);

  assert.equal(storyboard.scenes.length, 9);
  assert.equal(storyboard.width, 1920);
  assert.equal(storyboard.height, 1080);
  assert.equal(storyboard.fps, 30);
  assert.equal(storyboard.targetTotalDurationSec, 150);

  assert.equal(storyboard.scenes.filter((s) => s.kind === "mobile").length, 7);
  assert.equal(storyboard.scenes.filter((s) => s.kind === "diagram").length, 1);
  assert.equal(storyboard.scenes.filter((s) => s.kind === "desktop").length, 1);
  assert.ok(storyboard.scenes.some((s) => s.route === "/admin"));

  for (const scene of storyboard.scenes) {
    assert.ok(scene.route !== "/pitch");
    assert.ok(!scene.route.startsWith("/pitch/"));
    assert.ok(scene.captionHeadline.length > 0);
    assert.ok(scene.voiceover.length > 30);
    assert.doesNotMatch(scene.voiceover, /\bgemini\b/i);
  }
});

test("validateVideoStoryboard rejects /pitch routes, Gemini brand mentions, and missing narration", () => {
  const base = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), "data/VIDEO_STORYBOARD.json"),
      "utf8",
    ),
  );
  const withPitch = structuredClone(base);
  withPitch.scenes[0].route = "/pitch";
  assert.throws(() => validateVideoStoryboard(withPitch), /forbidden/i);

  const withGemini = structuredClone(base);
  withGemini.scenes[1].voiceover = "Alfred uses Google Gemini for this.";
  assert.throws(() => validateVideoStoryboard(withGemini), /Alfred/i);

  const emptyVoiceover = structuredClone(base);
  emptyVoiceover.scenes[1].voiceover = "   ";
  assert.throws(
    () => validateVideoStoryboard(emptyVoiceover),
    /non-empty/i,
  );
});

test("calibrateSceneDurations stretches total duration cleanly to targetTotalDurationSec", () => {
  const storyboard = validateVideoStoryboard(
    JSON.parse(
      fs.readFileSync(
        path.resolve(process.cwd(), "data/VIDEO_STORYBOARD.json"),
        "utf8",
      ),
    ),
  );
  const measured: Record<string, number> = {};
  for (const s of storyboard.scenes) {
    measured[s.id] = 14.0;
  }
  const calibrated = calibrateSceneDurations(measured, storyboard.scenes, 150);
  const sum = Object.values(calibrated).reduce(
    (acc, entry) => acc + entry.targetDurationSec,
    0,
  );
  assert.ok(Math.abs(sum - 150) < 0.05, `Expected ~150s, got ${sum}`);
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

test("extractMockDataCounts and resolveStoryboardTemplates resolve verified mock house/city counts and Tali's review updates", () => {
  const seedRaw = JSON.parse(
    fs.readFileSync(
      path.resolve(process.cwd(), "data/SEED_COMMUNITY.json"),
      "utf8",
    ),
  );
  const counts = extractMockDataCounts(seedRaw);
  assert.equal(counts.houseCount, 24);
  assert.equal(counts.cityCount, 6);
  assert.equal(counts.clubCount, 24);

  const rawStoryboard = validateVideoStoryboard(
    JSON.parse(
      fs.readFileSync(
        path.resolve(process.cwd(), "data/VIDEO_STORYBOARD.json"),
        "utf8",
      ),
    ),
  );
  const resolved = resolveStoryboardTemplates(rawStoryboard, counts);

  assert.ok(resolved.scenes[0].featurePills.includes("Auto House Registration"));
  assert.match(resolved.scenes[1].captionSubline, /free time slots/i);
  assert.ok(!resolved.scenes[2].featurePills.includes("One-Tap Door Unlock"));
  assert.ok(!resolved.scenes[2].featurePills.includes("House Telemetry & Tickets"));
  assert.match(
    resolved.scenes[2].voiceover,
    /alongside the current Cohabs Feed, Home information, Chat, and Community pages\./,
  );
  assert.match(
    resolved.scenes[3].voiceover,
    /One tap opens the Alfred Planner where you can add your current mood, choose if you want to meet your housemates/,
  );
  assert.match(
    resolved.scenes[5].captionSubline,
    /24 houses across 6 cities/,
  );
  for (const scene of resolved.scenes) {
    assert.doesNotMatch(scene.captionSubline, /\{\{/);
    assert.doesNotMatch(scene.voiceover, /\{\{/);
  }
});

test("computeDiagramCueSchedule returns 7 progressive ordered stages spanning totalDurationSec", () => {
  const cues = computeDiagramCueSchedule(21.69, 22.49);
  assert.equal(cues.length, 7);
  assert.deepEqual(
    cues.map((c) => c.activeStage),
    [1, 2, 3, 3, 3, 3, 4],
  );
  assert.deepEqual(
    cues.map((c) => c.activeWeightIndex),
    [null, null, 0, 1, 2, 3, null],
  );

  for (let i = 1; i < cues.length; i += 1) {
    assert.ok(cues[i].startSec > cues[i - 1].startSec);
  }
  const sumDuration = cues.reduce((acc, c) => acc + c.durationSec, 0);
  assert.ok(
    Math.abs(sumDuration - 22.49) < 0.02,
    `Expected ~22.49s, got ${sumDuration}`,
  );
});
