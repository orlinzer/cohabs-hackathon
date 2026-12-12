import { execFile } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import {
  extractMockDataCounts,
  resolveStoryboardTemplates,
  validateVideoStoryboard,
} from "../src/lib/video-storyboard.ts";

export const execFileAsync = promisify(execFile);

export const ROOT_DIR = path.resolve(
  path.dirname(new URL(import.meta.url).pathname),
  "..",
);

export const STORYBOARD_PATH = path.join(ROOT_DIR, "data/VIDEO_STORYBOARD.json");
export const SEED_COMMUNITY_PATH = path.join(
  ROOT_DIR,
  "data/SEED_COMMUNITY.json",
);
export const ASSETS_DIR = path.join(ROOT_DIR, "app-scripts/assets");
export const PHONE_FRAME_SVG = path.join(ASSETS_DIR, "phone-frame.svg");
export const PHONE_FRAME_PNG = path.join(ASSETS_DIR, "phone-frame.png");
export const PHONE_MASK_PNG = path.join(ASSETS_DIR, "phone-mask.png");
export const DESKTOP_FRAME_PNG = path.join(ASSETS_DIR, "desktop-frame.png");

export const DEFAULT_BASE_URL = "https://cohabs-hackathon-2dp2h.ondigitalocean.app";
export const DEFAULT_OUT_MP4 = path.join(
  ROOT_DIR,
  "out/cohabs-meetups-pitch-demo.mp4",
);
export const WORK_DIR = path.join(ROOT_DIR, "out/video-work");

/**
 * Safely populates process.env from `.env` if keys are not already defined.
 * Never logs any secret values to stdout or stderr.
 */
export function loadDotEnvIfNeeded(envPath = path.join(ROOT_DIR, ".env")) {
  if (!fs.existsSync(envPath)) {
    return;
  }
  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) {
      continue;
    }
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

export function resolveChromeExecutable() {
  const candidates = [
    process.env.CHROME_EXECUTABLE_PATH,
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/opt/google/chrome/chrome",
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    "Could not find Chrome/Chromium binary. Set CHROME_EXECUTABLE_PATH or install google-chrome.",
  );
}

export function loadStoryboardSync() {
  const raw = JSON.parse(fs.readFileSync(STORYBOARD_PATH, "utf8"));
  const validated = validateVideoStoryboard(raw);
  const seedRaw = JSON.parse(fs.readFileSync(SEED_COMMUNITY_PATH, "utf8"));
  const counts = extractMockDataCounts(seedRaw);
  return resolveStoryboardTemplates(validated, counts);
}

export async function probeMedia(filePath) {
  const { stdout } = await execFileAsync("ffprobe", [
    "-v",
    "quiet",
    "-print_format",
    "json",
    "-show_format",
    "-show_streams",
    filePath,
  ]);
  return JSON.parse(stdout);
}

export async function getMediaDurationSec(filePath) {
  const info = await probeMedia(filePath);
  const raw = info?.format?.duration;
  const parsed = raw ? Number.parseFloat(String(raw)) : 0;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}
