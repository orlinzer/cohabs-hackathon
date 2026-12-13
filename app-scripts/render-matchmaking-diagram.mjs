import path from "node:path";
import { chromium } from "playwright-core";
import {
  computeDiagramCueSchedule,
  validateVideoStoryboard,
} from "../src/lib/video-storyboard.ts";
import {
  ROOT_DIR,
  WORK_DIR,
  ensureDir,
  loadStoryboardSync,
  resolveChromeExecutable,
} from "./video-utils.mjs";

export const DOCS_DIAGRAM_PNG = path.join(
  ROOT_DIR,
  "docs/usage/alfred-matchmaking-diagram.png",
);
export const VIDEO_DIAGRAM_PNG = path.join(WORK_DIR, "diagrams/scene-05.png");
export const DIAGRAM_STEP_FRAMES = computeDiagramCueSchedule(21.69, 22.49).map(
  (cue) => ({
    id: cue.id,
    activeStage: cue.activeStage,
    activeWeightIndex: cue.activeWeightIndex,
    filePath: path.join(WORK_DIR, `diagrams/scene-05-${cue.id}.png`),
  }),
);

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function stageClass(stageNum, activeStage) {
  if (activeStage == null) return "";
  if (stageNum === activeStage) return " stage-active";
  if (stageNum < activeStage) return " stage-done";
  return " stage-hidden";
}

function arrowClass(targetStageNum, activeStage) {
  if (activeStage == null) return "";
  if (targetStageNum === activeStage) return " arrow-active";
  if (targetStageNum < activeStage) return " arrow-done";
  return " stage-hidden";
}

function stageBadgeText(stageNum, defaultLabel, activeStage) {
  if (activeStage == null) return defaultLabel;
  if (stageNum === activeStage) return `● ACTIVE · STAGE 0${stageNum}`;
  if (stageNum < activeStage) return `✓ ${defaultLabel}`;
  return defaultLabel;
}

function weightRowClass(idx, activeStage, activeWeightIndex) {
  if (activeStage == null || activeWeightIndex == null) return "weight-row";
  if (idx === activeWeightIndex) return "weight-row weight-active";
  if (idx < activeWeightIndex) return "weight-row weight-done";
  return "weight-row weight-upcoming";
}

function buildFlowMarkup({ activeStage = null, activeWeightIndex = null } = {}) {
  return `
  <div class="flow-grid">
    <div class="node${stageClass(1, activeStage)}">
      <div class="node-num">${stageBadgeText(1, "STAGE 01 · RESIDENT & HOUSE SIGNALS", activeStage)}</div>
      <div class="node-title">Real Context Inputs</div>
      <ul class="node-list">
        <li><strong>Interests &amp; Want to Try</strong><span>Hobbies + beginner-friendly skills</span></li>
        <li><strong>Exact Free Hours</strong><span>Day slots &amp; evening time windows</span></li>
        <li><strong>Social Scope</strong><span>My House, City, or Global Virtual</span></li>
        <li><strong>Cohabs Ecosystem</strong><span>22 Partner Perks &amp; City Clubs</span></li>
      </ul>
    </div>

    <div class="arrow${arrowClass(2, activeStage)}">→</div>

    <div class="node${stageClass(2, activeStage)}">
      <div class="node-num">${stageBadgeText(2, "STAGE 02 · RESPECTFUL FILTERS", activeStage)}</div>
      <div class="node-title">Safety &amp; Anti-Fatigue</div>
      <ul class="node-list">
        <li><strong>Quiet Hours</strong><span>Strict 22:00–09:00 push silence</span></li>
        <li><strong>Weekly Push Cap</strong><span>Respects resident alert budgets</span></li>
        <li><strong>Pass Memory</strong><span>Skips declined activity/slot pairs</span></li>
        <li><strong>Busy-Slot Shield</strong><span>Avoids overlapping plans</span></li>
      </ul>
    </div>

    <div class="arrow${arrowClass(3, activeStage)}">→</div>

    <div class="node node-highlight${stageClass(3, activeStage)}">
      <div class="node-num">${stageBadgeText(3, "STAGE 03 · TRANSPARENT SCORING", activeStage)}</div>
      <div class="node-title">40 / 30 / 20 / 10 Fit Score</div>
      <div class="weights">
        <div class="${weightRowClass(0, activeStage, activeWeightIndex)}">
          <div class="weight-top"><span>Shared Interests &amp; Vibe</span><strong>40%</strong></div>
          <div class="bar"><div class="fill fill-ink" style="width:88%"></div></div>
        </div>
        <div class="${weightRowClass(1, activeStage, activeWeightIndex)}">
          <div class="weight-top"><span>Free Time Overlap</span><strong>30%</strong></div>
          <div class="bar"><div class="fill fill-sage" style="width:72%"></div></div>
        </div>
        <div class="${weightRowClass(2, activeStage, activeWeightIndex)}">
          <div class="weight-top"><span>Nearby Perks &amp; Venue Fit</span><strong>20%</strong></div>
          <div class="bar"><div class="fill fill-blue" style="width:52%"></div></div>
        </div>
        <div class="${weightRowClass(3, activeStage, activeWeightIndex)}">
          <div class="weight-top"><span>Cross-House Variety</span><strong>10%</strong></div>
          <div class="bar"><div class="fill fill-terracotta" style="width:30%"></div></div>
        </div>
      </div>
    </div>

    <div class="arrow${arrowClass(4, activeStage)}">→</div>

    <div class="node node-mint${stageClass(4, activeStage)}">
      <div class="node-num">${stageBadgeText(4, "STAGE 04 · ZERO-HOST OUTPUT", activeStage)}</div>
      <div class="node-title">Ready-to-Join Group</div>
      <ul class="node-list">
        <li><strong>Micro-Group Quorum</strong><span>3–8 compatible neighbors invited</span></li>
        <li><strong>Auto Plan &amp; Venue</strong><span>Living room, Perk, or Video call</span></li>
        <li><strong>Attendance Lock-In</strong><span>Confirms who is truly showing up</span></li>
        <li><strong>22 Partner Perks</strong><span>Instant promo codes &amp; venues</span></li>
      </ul>
    </div>
  </div>`;
}

function sharedCss() {
  return `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    background: #F8F1E7;
    color: #141413;
    font-family: "Liberation Sans", "DejaVu Sans", "Noto Sans", system-ui, sans-serif;
  }
  .flow-grid {
    display: grid;
    grid-template-columns: 1fr 34px 1fr 34px 1.12fr 34px 1fr;
    align-items: stretch;
    gap: 8px;
    padding: 18px 14px;
  }
  .stage-hidden {
    opacity: 0;
    visibility: hidden;
  }
  .stage-done {
    opacity: 0.72;
    transform: scale(0.95);
    filter: saturate(0.85);
  }
  .stage-active {
    position: relative;
    z-index: 10;
    transform: scale(1.07);
    border: 3.5px solid #141413 !important;
    background: #FFFFFF !important;
    box-shadow: 0 12px 0 #141413, 0 0 0 8px rgba(189, 209, 255, 0.85) !important;
  }
  .stage-active .node-num {
    background: #141413 !important;
    color: #C2E5CE !important;
  }
  .stage-done .node-num {
    background: #C2E5CE !important;
    color: #141413 !important;
  }
  .arrow-done { opacity: 0.48; }
  .arrow-active { color: #1A65F1; transform: scale(1.22); }
  .weight-row {
    padding: 4px 8px;
    border-radius: 12px;
    border: 2px solid transparent;
  }
  .weight-active {
    background: #D9DFEA;
    border: 2px solid #141413;
    padding: 8px 10px;
    transform: scale(1.04);
    box-shadow: 0 4px 0 #141413;
  }
  .weight-done {
    opacity: 0.88;
  }
  .weight-upcoming {
    opacity: 0.25;
  }
  .arrow {
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 32px;
    font-weight: 800;
    color: #141413;
  }
  .node {
    background: #FFFFFF;
    border: 2.5px solid #141413;
    border-radius: 22px;
    padding: 24px 22px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    box-shadow: 0 7px 0 #E5DDD0;
  }
  .node-highlight {
    background: #FAF8F5;
    box-shadow: 0 7px 0 #BDD1FF;
  }
  .node-mint {
    background: #EFF8F2;
    box-shadow: 0 7px 0 #C2E5CE;
  }
  .node-num {
    display: inline-block;
    align-self: flex-start;
    padding: 6px 12px;
    border-radius: 9999px;
    background: #D9DFEA;
    font-size: 12px;
    font-weight: 800;
    letter-spacing: 0.08em;
    color: #141413;
  }
  .node-mint .node-num {
    background: #C2E5CE;
  }
  .node-highlight .node-num {
    background: #BDD1FF;
  }
  .node-title {
    font-family: "Liberation Serif", Georgia, serif;
    font-size: 27px;
    font-weight: 700;
    line-height: 1.15;
    color: #141413;
  }
  .node-list {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 11px;
  }
  .node-list li {
    display: flex;
    flex-direction: column;
    gap: 2px;
    padding-bottom: 9px;
    border-bottom: 1px solid #ECE5D9;
  }
  .node-list li:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }
  .node-list strong {
    font-size: 16px;
    font-weight: 800;
    color: #141413;
  }
  .node-list span {
    font-size: 14px;
    font-weight: 500;
    color: #5E5A54;
    line-height: 1.3;
  }
  .weights {
    display: flex;
    flex-direction: column;
    gap: 15px;
    margin-top: 4px;
  }
  .weight-row {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .weight-top {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 15px;
    font-weight: 700;
  }
  .weight-top strong {
    font-size: 18px;
    font-weight: 800;
    color: #141413;
  }
  .bar {
    height: 12px;
    border-radius: 9999px;
    background: #E5DDD0;
    overflow: hidden;
  }
  .fill { height: 100%; border-radius: 9999px; }
  .fill-ink { background: #141413; }
  .fill-sage { background: #3D5A45; }
  .fill-blue { background: #6488EA; }
  .fill-terracotta { background: #C85A32; }
  `;
}

function buildDocsDiagramHtml() {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  ${sharedCss()}
  html, body { width: 1600px; height: 820px; overflow: hidden; }
  .wrap {
    width: 1600px;
    height: 820px;
    padding: 44px 52px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .header {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    border-bottom: 2px solid rgba(20, 20, 19, 0.14);
    padding-bottom: 20px;
  }
  .pill {
    display: inline-block;
    padding: 7px 16px;
    border-radius: 9999px;
    background: #C2E5CE;
    border: 1.5px solid #141413;
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 0.08em;
    margin-bottom: 10px;
  }
  h1 {
    font-family: "Liberation Serif", Georgia, serif;
    font-size: 46px;
    font-weight: 700;
    line-height: 1.08;
  }
  .sub {
    font-size: 19px;
    font-weight: 600;
    color: #5E5A54;
    max-width: 540px;
    text-align: right;
  }
  .footer {
    text-align: center;
    font-size: 15px;
    font-weight: 700;
    color: #5E5A54;
  }
</style>
</head>
<body>
  <div class="wrap">
    <div class="header">
      <div>
        <div class="pill">ALFRED MATCHMAKING ENGINE · ARCHITECTURE</div>
        <h1>How Alfred Connects Cohabs Residents</h1>
      </div>
      <div class="sub">From resident signals &amp; partner perks to transparent small-group plans with zero manual organizing.</div>
    </div>
    ${buildFlowMarkup()}
    <div class="footer">Cohabs Meetups · Zero-Host Community Matching &amp; Retention System</div>
  </div>
</body>
</html>`;
}

function buildVideoDiagramSlideHtml(
  storyboard,
  scene,
  index,
  cue = { activeStage: null, activeWeightIndex: null },
) {
  const total = storyboard.scenes.length;
  const pct = Math.round(((index + 1) / total) * 100);
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  ${sharedCss()}
  html, body { width: 1920px; height: 1080px; overflow: hidden; }
  .canvas {
    width: 1920px;
    height: 1080px;
    padding: 48px 84px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .top-bar {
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
  .title-strip {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
  }
  .scene-badge {
    display: inline-flex;
    padding: 10px 22px;
    border-radius: 9999px;
    background: #C2E5CE;
    border: 2px solid #141413;
    font-size: 18px;
    font-weight: 800;
    letter-spacing: 0.06em;
  }
  .headline {
    font-size: 48px;
    font-weight: 800;
    letter-spacing: -0.02em;
    margin-top: 8px;
  }
  .caption-card {
    background: #141413;
    color: #F8F1E7;
    border-radius: 22px;
    padding: 22px 32px;
    border: 2px solid #141413;
    box-shadow: 0 9px 0 #BDD1FF;
  }
  .caption-label {
    font-size: 13px;
    font-weight: 800;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #C2E5CE;
    margin-bottom: 6px;
  }
  .caption-text {
    font-size: 26px;
    line-height: 1.34;
    font-weight: 700;
    color: #FFFFFF;
  }
</style>
</head>
<body>
  <div class="canvas">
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

    <div class="title-strip">
      <div>
        <div class="scene-badge">${escapeHtml(scene.badge)}</div>
        <div class="headline">${escapeHtml(scene.captionHeadline)}</div>
      </div>
    </div>

    ${buildFlowMarkup(cue)}

    <div class="caption-card">
      <div class="caption-label">Alfred · Cohabs Meetups</div>
      <div class="caption-text">“${escapeHtml(scene.voiceover)}”</div>
    </div>
  </div>
</body>
</html>`;
}

export async function renderMatchmakingDiagrams() {
  ensureDir(path.dirname(DOCS_DIAGRAM_PNG));
  ensureDir(path.dirname(VIDEO_DIAGRAM_PNG));

  const storyboard = validateVideoStoryboard(loadStoryboardSync());
  const diagramIndex = storyboard.scenes.findIndex((s) => s.kind === "diagram");
  if (diagramIndex < 0) {
    throw new Error("No scene with kind: 'diagram' found in VIDEO_STORYBOARD.json.");
  }
  const scene = storyboard.scenes[diagramIndex];

  const browser = await chromium.launch({
    executablePath: resolveChromeExecutable(),
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });

  try {
    const docsPage = await browser.newPage({
      viewport: { width: 1600, height: 820 },
      deviceScaleFactor: 1,
    });
    await docsPage.setContent(buildDocsDiagramHtml());
    await docsPage.screenshot({ path: DOCS_DIAGRAM_PNG });
    await docsPage.close();

    const videoPage = await browser.newPage({
      viewport: { width: storyboard.width, height: storyboard.height },
      deviceScaleFactor: 1,
    });
    await videoPage.setContent(buildVideoDiagramSlideHtml(storyboard, scene, diagramIndex));
    await videoPage.screenshot({ path: VIDEO_DIAGRAM_PNG });

    const stepFramePaths = [];
    for (const stepSpec of DIAGRAM_STEP_FRAMES) {
      await videoPage.setContent(
        buildVideoDiagramSlideHtml(storyboard, scene, diagramIndex, stepSpec),
      );
      await videoPage.screenshot({ path: stepSpec.filePath });
      stepFramePaths.push(stepSpec.filePath);
    }
    await videoPage.close();
    return {
      docsDiagramPath: DOCS_DIAGRAM_PNG,
      videoDiagramPath: VIDEO_DIAGRAM_PNG,
      stepFramePaths,
    };
  } finally {
    await browser.close();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const res = await renderMatchmakingDiagrams();
  console.log("Matchmaking diagrams rendered:", {
    docs: path.relative(process.cwd(), res.docsDiagramPath),
    videoSlide: path.relative(process.cwd(), res.videoDiagramPath),
  });
}
