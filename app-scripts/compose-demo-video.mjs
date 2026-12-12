import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import {
  computeDiagramCueSchedule,
  computeSceneTiming,
  validateVideoStoryboard,
} from "../src/lib/video-storyboard.ts";
import {
  DESKTOP_FRAME_GEOMETRY,
  FRAME_GEOMETRY,
} from "./fetch-phone-frame.mjs";
import { VIDEO_DIAGRAM_PNG } from "./render-matchmaking-diagram.mjs";
import {
  DEFAULT_OUT_MP4,
  DESKTOP_FRAME_PNG,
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
  const isDesktop = scene.kind === "desktop";

  const pillsHtml = scene.featurePills
    .map(
      (pill) =>
        `<span style="display:inline-flex;align-items:center;padding:${isDesktop ? "9px 16px" : "12px 24px"};border-radius:9999px;background:#FFFFFF;border:2px solid #D8CFC0;color:#141413;font-size:${isDesktop ? 16 : 21}px;font-weight:700;letter-spacing:-0.01em;box-shadow:0 3px 0 #D9DFEA;">${escapeHtml(pill)}</span>`,
    )
    .join("");

  if (isDesktop) {
    // Sleek full-width top header + right editorial panel beside the 1160x764 desktop browser window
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
  .top-header {
    position: absolute;
    left: 52px;
    right: 64px;
    top: 44px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 18px;
    border-bottom: 2px solid rgba(20, 20, 19, 0.12);
  }
  .brand-wrap { display: flex; align-items: center; gap: 16px; }
  .brand-mark {
    width: 46px; height: 46px; border-radius: 13px;
    background: #141413; color: #F8F1E7;
    display: flex; align-items: center; justify-content: center;
    font-family: "Liberation Serif", Georgia, serif; font-size: 28px; font-weight: 700;
  }
  .brand-title { font-family: "Liberation Serif", Georgia, serif; font-size: 30px; font-weight: 700; }
  .brand-sub { font-size: 17px; font-weight: 600; color: #5E5A54; }
  .step-box { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
  .step-text { font-size: 17px; font-weight: 800; letter-spacing: 0.08em; }
  .progress-track { width: 240px; height: 10px; border-radius: 9999px; background: #E5DDD0; overflow: hidden; }
  .progress-fill { width: ${pct}%; height: 100%; background: #141413; border-radius: 9999px; }

  .side-col {
    position: absolute;
    left: 1246px;
    right: 64px;
    top: 176px;
    bottom: 92px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .hero-copy { display: flex; flex-direction: column; gap: 18px; }
  .scene-badge {
    display: inline-flex; align-self: flex-start;
    padding: 10px 20px; border-radius: 9999px;
    background: #C2E5CE; border: 2px solid #141413;
    font-size: 16px; font-weight: 800; letter-spacing: 0.06em;
  }
  .headline {
    font-size: 46px; line-height: 1.08; font-weight: 800;
    letter-spacing: -0.025em;
  }
  .subline {
    font-size: 23px; line-height: 1.38; font-weight: 600; color: #3D3A35;
  }
  .pills { display: flex; flex-wrap: wrap; gap: 10px; }
  .caption-card {
    background: #141413; color: #F8F1E7;
    border-radius: 20px; padding: 24px 26px;
    border: 2px solid #141413; box-shadow: 0 9px 0 #BDD1FF;
  }
  .caption-label {
    font-size: 13px; font-weight: 800; letter-spacing: 0.14em;
    text-transform: uppercase; color: #C2E5CE; margin-bottom: 8px;
  }
  .caption-text {
    font-size: 23px; line-height: 1.38; font-weight: 700; color: #FFFFFF;
  }
</style>
</head>
<body>
  <div class="top-header">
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

  <div class="side-col">
    <div class="hero-copy">
      <div class="scene-badge">${escapeHtml(scene.badge)}</div>
      <div class="headline">${escapeHtml(scene.captionHeadline)}</div>
      <div class="subline">${escapeHtml(scene.captionSubline)}</div>
      <div class="pills">${pillsHtml}</div>
    </div>

    <div class="caption-card">
      <div class="caption-label">Alfred · Community Managers</div>
      <div class="caption-text">“${escapeHtml(scene.voiceover)}”</div>
    </div>
  </div>
</body>
</html>`;
  }

  // Standard Mobile stage overlay (left 690px kept clear for Titanium Phone Bezel)
  const isLongCaption = scene.voiceover.length > 260;
  const headlineSize = isLongCaption ? 58 : 64;
  const sublineSize = isLongCaption ? 27 : 29;
  const captionPad = isLongCaption ? "20px 30px" : "26px 34px";
  const captionFontSize = isLongCaption ? 22 : 27;
  const captionLineHeight = isLongCaption ? 1.32 : 1.38;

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
  .stage { position: relative; width: 1920px; height: 1080px; }
  .right-col {
    position: absolute;
    left: 690px; right: 96px; top: 72px; bottom: 72px;
    display: flex; flex-direction: column; justify-content: space-between;
  }
  .top-bar {
    display: flex; align-items: center; justify-content: space-between;
    padding-bottom: 24px; border-bottom: 2px solid rgba(20, 20, 19, 0.12);
  }
  .brand-wrap { display: flex; align-items: center; gap: 16px; }
  .brand-mark {
    width: 48px; height: 48px; border-radius: 14px;
    background: #141413; color: #F8F1E7;
    display: flex; align-items: center; justify-content: center;
    font-family: "Liberation Serif", Georgia, serif; font-size: 30px; font-weight: 700;
  }
  .brand-title { font-family: "Liberation Serif", Georgia, serif; font-size: 32px; font-weight: 700; color: #141413; }
  .brand-sub { font-size: 18px; font-weight: 600; color: #5E5A54; }
  .step-box { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
  .step-text { font-size: 18px; font-weight: 800; letter-spacing: 0.08em; color: #141413; }
  .progress-track { width: 240px; height: 10px; border-radius: 9999px; background: #E5DDD0; overflow: hidden; }
  .progress-fill { width: ${pct}%; height: 100%; background: #141413; border-radius: 9999px; }
  .hero-copy { display: flex; flex-direction: column; gap: 22px; margin-top: -10px; }
  .scene-badge {
    display: inline-flex; align-self: flex-start;
    padding: 12px 24px; border-radius: 9999px;
    background: #C2E5CE; border: 2px solid #141413;
    font-size: 20px; font-weight: 800; letter-spacing: 0.06em; color: #141413;
  }
  .headline {
    font-size: ${headlineSize}px; line-height: 1.08; font-weight: 800;
    letter-spacing: -0.025em; color: #141413;
  }
  .subline {
    font-size: ${sublineSize}px; line-height: 1.4; font-weight: 600;
    color: #3D3A35; max-width: 1040px;
  }
  .pills { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 4px; }
  .caption-card {
    background: #141413; color: #F8F1E7;
    border-radius: 24px; padding: ${captionPad};
    border: 2px solid #141413; box-shadow: 0 10px 0 #BDD1FF;
  }
  .caption-label {
    font-size: 14px; font-weight: 800; letter-spacing: 0.14em;
    text-transform: uppercase; color: #C2E5CE; margin-bottom: 10px;
  }
  .caption-text {
    font-size: ${captionFontSize}px; line-height: ${captionLineHeight}; font-weight: 700; color: #FFFFFF;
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
        <div class="caption-label">Alfred · Cohabs Meetups</div>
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
      if (scene.kind === "diagram") {
        continue;
      }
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
  const phoneX = 118;
  const phoneY = Math.round((storyboard.height - FRAME_GEOMETRY.frameHeight) / 2);
  const desktopX = 48;
  const desktopY = 176;

  const segmentPaths = [];
  for (let i = 0; i < storyboard.scenes.length; i += 1) {
    const scene = storyboard.scenes[i];
    const rec = recording.scenes[scene.id];
    const aud = durations[scene.id];
    if (!aud) {
      throw new Error(`Missing audio metadata for ${scene.id}.`);
    }

    const segPath = path.join(SEGMENTS_DIR, `${scene.id}.mp4`);
    const targetSec = Number(aud.durationSec);

    if (scene.kind === "diagram") {
      const speechSec = Number(aud.speechDurationSec || targetSec);
      const cues = computeDiagramCueSchedule(speechSec, targetSec);
      const stepFrameInputs = cues.map((cue) => ({
        cue,
        filePath: path.join(WORK_DIR, `diagrams/scene-05-${cue.id}.png`),
      }));
      const allStepsPresent = stepFrameInputs.every((item) =>
        fs.existsSync(item.filePath),
      );

      if (allStepsPresent && cues.length > 1) {
        const fadeSec = Number(
          Math.min(0.2, ...cues.map((c) => c.durationSec * 0.4)).toFixed(3),
        );
        console.log(
          `  [${i + 1}/${storyboard.scenes.length}] Compositing animated ${cues.length}-step diagram ${scene.id} (audio=${targetSec.toFixed(2)}s)...`,
        );

        const ffArgs = ["-y"];
        for (let k = 0; k < stepFrameInputs.length; k += 1) {
          const item = stepFrameInputs[k];
          const inputDur =
            k < stepFrameInputs.length - 1
              ? item.cue.durationSec + fadeSec
              : item.cue.durationSec;
          ffArgs.push(
            "-loop",
            "1",
            "-t",
            inputDur.toFixed(3),
            "-i",
            item.filePath,
          );
        }
        ffArgs.push("-i", aud.wavPath);
        const audioInputIdx = stepFrameInputs.length;

        const filterParts = [];
        for (let k = 0; k < stepFrameInputs.length; k += 1) {
          filterParts.push(
            `[${k}:v]fps=${storyboard.fps},scale=${storyboard.width}:${storyboard.height},format=yuv420p[s${k}]`,
          );
        }
        let prevLabel = "s0";
        for (let k = 1; k < stepFrameInputs.length; k += 1) {
          const outLabel = k === stepFrameInputs.length - 1 ? "vout" : `xf${k}`;
          filterParts.push(
            `[${prevLabel}][s${k}]xfade=transition=fade:duration=${fadeSec.toFixed(3)}:offset=${stepFrameInputs[k].cue.startSec.toFixed(3)}[${outLabel}]`,
          );
          prevLabel = outLabel;
        }

        ffArgs.push(
          "-filter_complex",
          filterParts.join(";"),
          "-map",
          "[vout]",
          "-map",
          `${audioInputIdx}:a`,
          "-t",
          targetSec.toFixed(3),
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
        );
        await execFileAsync("ffmpeg", ffArgs);
        segmentPaths.push(segPath);
        continue;
      }

      const diagramPng = rec?.diagramPath || VIDEO_DIAGRAM_PNG;
      console.log(
        `  [${i + 1}/${storyboard.scenes.length}] Rendering diagram ${scene.id} (audio=${targetSec.toFixed(2)}s)...`,
      );
      await execFileAsync("ffmpeg", [
        "-y",
        "-loop",
        "1",
        "-i",
        diagramPng,
        "-i",
        aud.wavPath,
        "-vf",
        `fps=${storyboard.fps},scale=${storyboard.width}:${storyboard.height},format=yuv420p`,
        "-map",
        "0:v",
        "-map",
        "1:a",
        "-t",
        targetSec.toFixed(3),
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
      continue;
    }

    if (!rec) {
      throw new Error(`Missing recording metadata for ${scene.id}.`);
    }

    const readyOffsetSec = Number(rec.readyOffsetSec || 0);
    const effectiveRawSec = Math.max(0.5, Number(rec.rawDurationSec) - readyOffsetSec);
    const timing = computeSceneTiming(targetSec, effectiveRawSec);
    const ptsExpr =
      timing.speedFactor !== 1
        ? `(PTS-STARTPTS)/${timing.speedFactor}`
        : "(PTS-STARTPTS)";
    const extraPadSec = Number((timing.padTailSec + 2.0).toFixed(2));

    console.log(
      `  [${i + 1}/${storyboard.scenes.length}] Compositing ${scene.kind} ${scene.id} (audio=${timing.targetDurationSec.toFixed(2)}s, speed=${timing.speedFactor}x)...`,
    );

    if (scene.kind === "desktop") {
      const filterComplex = [
        `[1:v]setpts=${ptsExpr},fps=${storyboard.fps},tpad=stop_mode=clone:stop_duration=${extraPadSec},scale=${DESKTOP_FRAME_GEOMETRY.screenWidth}:${DESKTOP_FRAME_GEOMETRY.screenHeight}:flags=lanczos,format=rgba[screen]`,
        `[0:v][screen]overlay=x=${desktopX + DESKTOP_FRAME_GEOMETRY.screenX}:y=${desktopY + DESKTOP_FRAME_GEOMETRY.screenY}:shortest=1[stage1]`,
        `[stage1][2:v]overlay=x=${desktopX}:y=${desktopY}[stage2]`,
        `[stage2][3:v]overlay=x=0:y=0,format=yuv420p[vout]`,
      ].join(";");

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
        "-i",
        DESKTOP_FRAME_PNG,
        "-i",
        overlayPaths[scene.id],
        "-i",
        aud.wavPath,
        "-filter_complex",
        filterComplex,
        "-map",
        "[vout]",
        "-map",
        "4:a",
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
      continue;
    }

    // Mobile phone bezel composite
    const filterComplex = [
      `[1:v]setpts=${ptsExpr},fps=${storyboard.fps},tpad=stop_mode=clone:stop_duration=${extraPadSec},scale=${FRAME_GEOMETRY.screenWidth}:${FRAME_GEOMETRY.screenHeight}:flags=lanczos,pad=${FRAME_GEOMETRY.frameWidth}:${FRAME_GEOMETRY.frameHeight}:${FRAME_GEOMETRY.screenX}:${FRAME_GEOMETRY.screenY}:color=black@0,format=rgba[screen]`,
      `[2:v]format=gray[mask]`,
      `[screen][mask]alphamerge[masked_phone]`,
      `[0:v][masked_phone]overlay=x=${phoneX}:y=${phoneY}:shortest=1[stage1]`,
      `[stage1][3:v]overlay=x=${phoneX}:y=${phoneY}[stage2]`,
      `[stage2][4:v]overlay=x=0:y=0,format=yuv420p[vout]`,
    ].join(";");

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
