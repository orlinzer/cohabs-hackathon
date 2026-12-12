import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import {
  computeSceneTiming,
  validateVideoStoryboard,
} from "../src/lib/video-storyboard.ts";
import { FRAME_GEOMETRY } from "./fetch-phone-frame.mjs";
import {
  DEFAULT_OUT_MP4,
  PHONE_FRAME_PNG,
  PHONE_MASK_PNG,
  WORK_DIR,
  ensureDir,
  execFileAsync,
  loadStoryboardSync,
  probeMedia,
  resolveChromeExecutable,
} from "./video-utils.mjs";

const OVERLAYS_DIR = path.join(WORK_DIR, "overlays");
const SEGMENTS_DIR = path.join(WORK_DIR, "segments");

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildOverlayHtml(storyboard, scene, index) {
  const total = storyboard.scenes.length;
  const pct = Math.round(((index + 1) / total) * 100);
  const pillsHtml = scene.featurePills
    .map(
      (pill) =>
        `<span style="display:inline-flex;align-items:center;padding:12px 24px;border-radius:9999px;background:#FFFFFF;border:2px solid #D8CFC0;color:#141413;font-size:21px;font-weight:700;letter-spacing:-0.01em;box-shadow:0 3px 0 #D9DFEA;">${escapeHtml(pill)}</span>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 1920px;
    height: 1080px;
    background: transparent;
    overflow: hidden;
    font-family: "Liberation Sans", "DejaVu Sans", "Noto Sans", system-ui, sans-serif;
    color: #141413;
  }
  .stage {
    position: relative;
    width: 1920px;
    height: 1080px;
  }
  .right-col {
    position: absolute;
    left: 690px;
    right: 96px;
    top: 72px;
    bottom: 72px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .top-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 24px;
    border-bottom: 2px solid rgba(20, 20, 19, 0.12);
  }
  .brand-wrap {
    display: flex;
    align-items: center;
    gap: 16px;
  }
  .brand-mark {
    width: 48px;
    height: 48px;
    border-radius: 14px;
    background: #141413;
    color: #F8F1E7;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: "Liberation Serif", Georgia, serif;
    font-size: 30px;
    font-weight: 700;
  }
  .brand-title {
    font-family: "Liberation Serif", Georgia, serif;
    font-size: 32px;
    font-weight: 700;
    color: #141413;
  }
  .brand-sub {
    font-size: 18px;
    font-weight: 600;
    color: #5E5A54;
  }
  .step-box {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 8px;
  }
  .step-text {
    font-size: 18px;
    font-weight: 800;
    letter-spacing: 0.08em;
    color: #141413;
  }
  .progress-track {
    width: 240px;
    height: 10px;
    border-radius: 9999px;
    background: #E5DDD0;
    overflow: hidden;
  }
  .progress-fill {
    width: ${pct}%;
    height: 100%;
    background: #141413;
    border-radius: 9999px;
  }
  .hero-copy {
    display: flex;
    flex-direction: column;
    gap: 24px;
    margin-top: -12px;
  }
  .scene-badge {
    display: inline-flex;
    align-self: flex-start;
    padding: 12px 24px;
    border-radius: 9999px;
    background: #C2E5CE;
    border: 2px solid #141413;
    font-size: 20px;
    font-weight: 800;
    letter-spacing: 0.06em;
    color: #141413;
  }
  .headline {
    font-size: 68px;
    line-height: 1.08;
    font-weight: 800;
    letter-spacing: -0.025em;
    color: #141413;
  }
  .subline {
    font-size: 30px;
    line-height: 1.4;
    font-weight: 600;
    color: #3D3A35;
    max-width: 1040px;
  }
  .pills {
    display: flex;
    flex-wrap: wrap;
    gap: 14px;
    margin-top: 6px;
  }
  .caption-card {
    background: #141413;
    color: #F8F1E7;
    border-radius: 24px;
    padding: 28px 34px;
    border: 2px solid #141413;
    box-shadow: 0 10px 0 #BDD1FF;
  }
  .caption-label {
    font-size: 14px;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #C2E5CE;
    margin-bottom: 10px;
  }
  .caption-text {
    font-size: 29px;
    line-height: 1.38;
    font-weight: 700;
    color: #FFFFFF;
  }
</style>
</head>
<body>
  <div class="stage">
    <div class="right-col">
      <div class="top-bar">
        <div class="brand-wrap">
          <div class="brand-mark">C</div>
          <div>
            <div class="brand-title">${escapeHtml(storyboard.title)}</div>
            <div class="brand-sub">${escapeHtml(storyboard.subtitle)}</div>
          </div>
        </div>
        <div class="step-box">
          <div class="step-text">STEP 0${scene.stepNumber} / 0${total} · ${escapeHtml(scene.route)}</div>
          <div class="progress-track"><div class="progress-fill"></div></div>
        </div>
      </div>

      <div class="hero-copy">
        <div class="scene-badge">${escapeHtml(scene.badge)}</div>
        <div class="headline">${escapeHtml(scene.captionHeadline)}</div>
        <div class="subline">${escapeHtml(scene.captionSubline)}</div>
        <div class="pills">${pillsHtml}</div>
      </div>

      <div class="caption-card">
        <div class="caption-label">Alfred Narrator · Gemini TTS</div>
        <div class="caption-text">“${escapeHtml(scene.voiceover)}”</div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

async function renderSceneOverlays(storyboard) {
  ensureDir(OVERLAYS_DIR);
  const browser = await chromium.launch({
    executablePath: resolveChromeExecutable(),
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });

  try {
    const page = await browser.newPage({
      viewport: { width: storyboard.width, height: storyboard.height },
      deviceScaleFactor: 1,
    });

    const overlayPaths = {};
    for (let i = 0; i < storyboard.scenes.length; i += 1) {
      const scene = storyboard.scenes[i];
      const html = buildOverlayHtml(storyboard, scene, i);
      const outPath = path.join(OVERLAYS_DIR, `${scene.id}.png`);
      await page.setContent(html);
      await page.screenshot({ path: outPath, omitBackground: true });
      overlayPaths[scene.id] = outPath;
    }
    await page.close();
    return overlayPaths;
  } finally {
    await browser.close();
  }
}

export async function composePitchVideo({ outPath = DEFAULT_OUT_MP4 } = {}) {
  ensureDir(SEGMENTS_DIR);
  ensureDir(path.dirname(outPath));

  const storyboard = validateVideoStoryboard(loadStoryboardSync());
  const durations = JSON.parse(
    fs.readFileSync(path.join(WORK_DIR, "audio/durations.json"), "utf8"),
  );
  const recording = JSON.parse(
    fs.readFileSync(
      path.join(WORK_DIR, "scenes/recording-manifest.json"),
      "utf8",
    ),
  );

  console.log("Rendering crisp Cohabs editorial caption overlays...");
  const overlayPaths = await renderSceneOverlays(storyboard);

  const canvasColor = storyboard.canvasHex.replace("#", "0x");
  const { frameWidth, frameHeight, screenX, screenY, screenWidth, screenHeight } =
    FRAME_GEOMETRY;
  const phoneX = 118;
  const phoneY = Math.round((storyboard.height - frameHeight) / 2);

  const segmentPaths = [];
  for (let i = 0; i < storyboard.scenes.length; i += 1) {
    const scene = storyboard.scenes[i];
    const rec = recording.scenes[scene.id];
    const aud = durations[scene.id];
    if (!rec || !aud) {
      throw new Error(`Missing recording or audio metadata for ${scene.id}.`);
    }

    const readyOffsetSec = Number(rec.readyOffsetSec || 0);
    const effectiveRawSec = Math.max(0.5, Number(rec.rawDurationSec) - readyOffsetSec);
    const timing = computeSceneTiming(Number(aud.durationSec), effectiveRawSec);
    const segPath = path.join(SEGMENTS_DIR, `${scene.id}.mp4`);

    const ptsExpr =
      timing.speedFactor !== 1
        ? `(PTS-STARTPTS)/${timing.speedFactor}`
        : "(PTS-STARTPTS)";
    const extraPadSec = Number((timing.padTailSec + 2.0).toFixed(2));

    const filterComplex = [
      `[1:v]setpts=${ptsExpr},fps=${storyboard.fps},tpad=stop_mode=clone:stop_duration=${extraPadSec},scale=${screenWidth}:${screenHeight}:flags=lanczos,pad=${frameWidth}:${frameHeight}:${screenX}:${screenY}:color=black@0,format=rgba[screen]`,
      `[2:v]format=gray[mask]`,
      `[screen][mask]alphamerge[masked_phone]`,
      `[0:v][masked_phone]overlay=x=${phoneX}:y=${phoneY}:shortest=1[stage1]`,
      `[stage1][3:v]overlay=x=${phoneX}:y=${phoneY}[stage2]`,
      `[stage2][4:v]overlay=x=0:y=0,format=yuv420p[vout]`,
    ].join(";");

    console.log(
      `  [${i + 1}/${storyboard.scenes.length}] Compositing ${scene.id} (audio=${timing.targetDurationSec.toFixed(2)}s, speed=${timing.speedFactor}x)...`,
    );

    await execFileAsync("ffmpeg", [
      "-y",
      "-f",
      "lavfi",
      "-i",
      `color=c=${canvasColor}:s=${storyboard.width}x${storyboard.height}:r=${storyboard.fps}:d=${timing.targetDurationSec.toFixed(3)}`,
      "-ss",
      readyOffsetSec.toFixed(3),
      "-i",
      rec.videoPath,
      "-loop",
      "1",
      "-i",
      PHONE_MASK_PNG,
      "-i",
      PHONE_FRAME_PNG,
      "-i",
      overlayPaths[scene.id],
      "-i",
      aud.wavPath,
      "-filter_complex",
      filterComplex,
      "-map",
      "[vout]",
      "-map",
      "5:a",
      "-t",
      timing.targetDurationSec.toFixed(3),
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-r",
      String(storyboard.fps),
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-ar",
      "48000",
      "-ac",
      "2",
      segPath,
    ]);

    segmentPaths.push(segPath);
  }

  const concatFile = path.join(SEGMENTS_DIR, "concat.txt");
  fs.writeFileSync(
    concatFile,
    segmentPaths.map((p) => `file '${p.replaceAll("'", "'\\''")}'`).join("\n"),
    "utf8",
  );

  console.log(`Concatenating ${segmentPaths.length} segments -> ${path.relative(process.cwd(), outPath)}...`);
  await execFileAsync("ffmpeg", [
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    concatFile,
    "-c",
    "copy",
    "-movflags",
    "+faststart",
    outPath,
  ]);

  const info = await probeMedia(outPath);
  const vStream = info.streams.find((s) => s.codec_type === "video");
  const aStream = info.streams.find((s) => s.codec_type === "audio");
  return {
    outPath,
    durationSec: Number.parseFloat(info.format.duration || "0"),
    sizeBytes: Number.parseInt(info.format.size || "0", 10),
    video: vStream
      ? `${vStream.codec_name} ${vStream.width}x${vStream.height} ${vStream.pix_fmt} ${vStream.r_frame_rate}`
      : "missing",
    audio: aStream
      ? `${aStream.codec_name} ${aStream.sample_rate}Hz ch=${aStream.channels}`
      : "missing",
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const outIdx = process.argv.indexOf("--out");
  const outPath = outIdx >= 0 ? path.resolve(process.argv[outIdx + 1]) : DEFAULT_OUT_MP4;
  const summary = await composePitchVideo({ outPath });
  console.log("Final pitch MP4 ready:", summary);
}
