import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright-core";
import { validateVideoStoryboard } from "../src/lib/video-storyboard.ts";
import {
  DEFAULT_BASE_URL,
  WORK_DIR,
  ensureDir,
  execFileAsync,
  getMediaDurationSec,
  loadDotEnvIfNeeded,
  loadStoryboardSync,
  resolveChromeExecutable,
} from "./video-utils.mjs";

const SCENES_DIR = path.join(WORK_DIR, "scenes");
const RAW_VIDEOS_DIR = path.join(WORK_DIR, "raw-videos");

/**
 * Installs a visible animated touch fingertip puck (for mobile) or pointer cursor (for desktop)
 * with smooth glide, press-down scale, dual-ring tap ripple, and drag-scroll trail.
 */
function buildTouchIndicatorScript(mode = "mobile") {
  const isDesktop = mode === "desktop";
  return `
(() => {
  if (window.__cohabsTouchDemo) return;

  const style = document.createElement('style');
  style.textContent = \`
    *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
    * { scrollbar-width: none !important; }
    @keyframes cohabsTouchRippleOuter {
      0% { transform: translate(-50%, -50%) scale(0.45); opacity: 0.95; }
      100% { transform: translate(-50%, -50%) scale(2.15); opacity: 0; }
    }
    @keyframes cohabsTouchRippleInner {
      0% { transform: translate(-50%, -50%) scale(0.6); opacity: 0.9; }
      100% { transform: translate(-50%, -50%) scale(1.45); opacity: 0; }
    }
    #cohabs-touch-puck {
      position: fixed;
      left: ${isDesktop ? 560 : 207}px;
      top: ${isDesktop ? 320 : 620}px;
      width: ${isDesktop ? 26 : 44}px;
      height: ${isDesktop ? 26 : 44}px;
      border-radius: 9999px;
      transform: translate(-50%, -50%) scale(1);
      background: ${isDesktop ? "rgba(20, 20, 19, 0.88)" : "rgba(255, 255, 255, 0.58)"};
      border: 2.5px solid #141413;
      box-shadow: 0 4px 14px rgba(20, 20, 19, 0.28), 0 0 0 5px rgba(189, 209, 255, 0.48);
      backdrop-filter: blur(2px);
      pointer-events: none;
      z-index: 2147483647;
      opacity: 0.95;
      transition: left 260ms cubic-bezier(0.22, 1, 0.36, 1), top 260ms cubic-bezier(0.22, 1, 0.36, 1), transform 140ms ease, background 140ms ease;
    }
    #cohabs-touch-puck::after {
      content: "";
      position: absolute;
      inset: ${isDesktop ? 6 : 11}px;
      border-radius: 9999px;
      background: ${isDesktop ? "#BDD1FF" : "rgba(20, 20, 19, 0.22)"};
    }
    #cohabs-touch-puck.is-pressed {
      transform: translate(-50%, -50%) scale(0.80);
      background: rgba(189, 209, 255, 0.85);
      box-shadow: 0 2px 8px rgba(20, 20, 19, 0.35), 0 0 0 8px rgba(194, 229, 206, 0.65);
    }
    #cohabs-scroll-trail {
      position: fixed;
      width: 6px;
      height: 0px;
      border-radius: 9999px;
      background: linear-gradient(to bottom, rgba(189, 209, 255, 0.15), rgba(20, 20, 19, 0.45));
      pointer-events: none;
      z-index: 2147483645;
      opacity: 0;
      transform: translateX(-50%);
      transition: opacity 150ms ease;
    }
  \`;

  function ensureElements() {
    if (!document.head || !document.body) return null;
    if (!document.getElementById('cohabs-touch-style')) {
      style.id = 'cohabs-touch-style';
      document.head.appendChild(style);
    }
    let puck = document.getElementById('cohabs-touch-puck');
    if (!puck) {
      puck = document.createElement('div');
      puck.id = 'cohabs-touch-puck';
      document.body.appendChild(puck);
    }
    let trail = document.getElementById('cohabs-scroll-trail');
    if (!trail) {
      trail = document.createElement('div');
      trail.id = 'cohabs-scroll-trail';
      document.body.appendChild(trail);
    }
    return { puck, trail };
  }

  function spawnRipple(x, y) {
    if (!document.body) return;
    const outer = document.createElement('div');
    outer.style.cssText = \`
      position: fixed; left: \${x}px; top: \${y}px;
      width: 44px; height: 44px; border-radius: 9999px;
      border: 2.5px solid #141413;
      background: rgba(189, 209, 255, 0.42);
      pointer-events: none; z-index: 2147483646;
      animation: cohabsTouchRippleOuter 650ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
    \`;
    const inner = document.createElement('div');
    inner.style.cssText = \`
      position: fixed; left: \${x}px; top: \${y}px;
      width: 30px; height: 30px; border-radius: 9999px;
      border: 2px solid #C2E5CE;
      pointer-events: none; z-index: 2147483646;
      animation: cohabsTouchRippleInner 520ms ease-out forwards;
    \`;
    document.body.appendChild(outer);
    document.body.appendChild(inner);
    setTimeout(() => { outer.remove(); inner.remove(); }, 700);
  }

  const controller = {
    moveTo(x, y) {
      const els = ensureElements();
      if (!els) return;
      els.puck.style.left = Math.round(x) + 'px';
      els.puck.style.top = Math.round(y) + 'px';
    },
    tapAt(x, y) {
      const els = ensureElements();
      if (!els) return;
      els.puck.style.left = Math.round(x) + 'px';
      els.puck.style.top = Math.round(y) + 'px';
      els.puck.classList.add('is-pressed');
      spawnRipple(x, y);
      setTimeout(() => els.puck.classList.remove('is-pressed'), 230);
    },
    setScrollDrag(active, x, y, deltaPx) {
      const els = ensureElements();
      if (!els) return;
      if (active) {
        els.puck.style.transition = 'transform 120ms ease, background 120ms ease';
        els.puck.style.left = Math.round(x) + 'px';
        els.puck.style.top = Math.round(y) + 'px';
        els.puck.classList.add('is-pressed');
        els.trail.style.left = Math.round(x) + 'px';
        els.trail.style.top = Math.round(deltaPx > 0 ? y - 10 : y - 56) + 'px';
        els.trail.style.height = '64px';
        els.trail.style.opacity = '0.9';
      } else {
        els.puck.classList.remove('is-pressed');
        els.puck.style.transition = 'left 260ms cubic-bezier(0.22, 1, 0.36, 1), top 260ms cubic-bezier(0.22, 1, 0.36, 1), transform 140ms ease, background 140ms ease';
        els.trail.style.opacity = '0';
      }
    }
  };

  window.__cohabsTouchDemo = controller;
  window.addEventListener('DOMContentLoaded', () => ensureElements(), { once: true });
  window.addEventListener('pointerdown', (e) => {
    controller.tapAt(e.clientX, e.clientY);
  }, { capture: true, passive: true });
})();
`;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function touchScroll(page, targetY, durationMs = 1150, viewportWidth = 414) {
  const scrollX = Math.round(viewportWidth * 0.56);
  const startTop = await page.evaluate(() => window.scrollY);
  const goingDown = targetY >= startTop;
  const fingerStartY = goingDown ? 640 : 320;
  const fingerEndY = goingDown ? 430 : 540;

  await page.evaluate(
    async ({ y, dur, x, fy1, fy2, down }) => {
      const demo = window.__cohabsTouchDemo;
      const startY = window.scrollY;
      const steps = 20;
      const stepMs = dur / steps;
      if (demo) demo.moveTo(x, fy1);
      await new Promise((r) => setTimeout(r, 110));
      for (let i = 1; i <= steps; i += 1) {
        const t = i / steps;
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        window.scrollTo(0, Math.round(startY + (y - startY) * ease));
        if (demo) {
          const curFy = fy1 + (fy2 - fy1) * ease;
          demo.setScrollDrag(true, x, curFy, down ? 1 : -1);
        }
        await new Promise((r) => setTimeout(r, stepMs));
      }
      if (demo) demo.setScrollDrag(false, x, fy2, 0);
    },
    { y: targetY, dur: durationMs, x: scrollX, fy1: fingerStartY, fy2: fingerEndY, down: goingDown },
  );
}

async function touchClick(page, locator, { timeout = 3500 } = {}) {
  try {
    const target = locator.first();
    await target.waitFor({ state: "visible", timeout });
    await target.scrollIntoViewIfNeeded();
    await wait(140);
    const box = await target.boundingBox();
    if (box) {
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      await page.evaluate(({ x, y }) => {
        window.__cohabsTouchDemo?.moveTo(x, y);
      }, { x: cx, y: cy });
      await wait(290);
      await page.evaluate(({ x, y }) => {
        window.__cohabsTouchDemo?.tapAt(x, y);
      }, { x: cx, y: cy });
      await wait(120);
    }
    await target.click();
    return true;
  } catch {
    return false;
  }
}

async function touchType(page, locator, text, { delay = 28 } = {}) {
  await touchClick(page, locator, { timeout: 4000 });
  await wait(120);
  await locator.first().pressSequentially(text, { delay });
}

async function waitUntilCue(actionStartMs, cueSec) {
  const targetMs = Math.max(0, Math.round(cueSec * 1000));
  const elapsedMs = Date.now() - actionStartMs;
  if (targetMs > elapsedMs) {
    await wait(targetMs - elapsedMs);
  }
}

async function paceRemaining(actionStartMs, readyOffsetSec, targetDurationSec) {
  const recordedElapsedSec = (Date.now() - actionStartMs) / 1000;
  const remainingSec = targetDurationSec - recordedElapsedSec;
  if (remainingSec > 0.2) {
    await wait(Math.round(remainingSec * 1000));
  } else {
    await wait(250);
  }
  return readyOffsetSec;
}

async function openScenePage(context, baseUrl, routePath, mode = "mobile") {
  const createdMs = Date.now();
  const page = await context.newPage();
  await page.addInitScript(buildTouchIndicatorScript(mode));
  await page.goto(`${baseUrl}${routePath}`, { waitUntil: "domcontentloaded", timeout: 25000 });
  await page.waitForTimeout(750);
  await page.evaluate(() => window.__cohabsTouchDemo?.moveTo(207, 560));
  const readyOffsetSec = Math.max(0, (Date.now() - createdMs - 250) / 1000);
  const actionStartMs = Date.now();
  return { page, readyOffsetSec, actionStartMs };
}

async function closeAndSaveScene(page, sceneId) {
  const video = page.video();
  await page.close();
  if (!video) {
    throw new Error(`Playwright video handle unavailable for ${sceneId}.`);
  }
  const destPath = path.join(SCENES_DIR, `${sceneId}.webm`);
  await video.saveAs(destPath);
  const rawDurationSec = await getMediaDurationSec(destPath);
  return { videoPath: destPath, rawDurationSec };
}

function ensurePlaywrightFfmpeg() {
  const cacheDir =
    process.env.PLAYWRIGHT_BROWSERS_PATH ||
    path.join(os.homedir(), ".cache/ms-playwright");
  const hasFfmpeg =
    fs.existsSync(cacheDir) &&
    fs.readdirSync(cacheDir).some((entry) => entry.startsWith("ffmpeg-"));
  if (!hasFfmpeg) {
    console.log("Installing Playwright ffmpeg helper binary (~2MB)...");
    return execFileAsync("npx", ["playwright-core", "install", "ffmpeg"]);
  }
  return Promise.resolve();
}

async function maybeCleanupDemoUser(baseUrl, demoEmail) {
  const adminEmail = process.env.DEMO_ADMIN_EMAIL?.trim();
  const adminPassword = process.env.DEMO_ADMIN_PASSWORD?.trim();
  if (!adminEmail || !adminPassword) {
    return false;
  }

  try {
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: adminEmail, password: adminPassword }),
    });
    if (!loginRes.ok) {
      return false;
    }
    const setCookie = loginRes.headers.get("set-cookie");
    if (!setCookie) {
      return false;
    }
    const cookie = setCookie.split(";")[0];
    const usersRes = await fetch(`${baseUrl}/api/admin/users`, {
      headers: { Cookie: cookie },
    });
    if (!usersRes.ok) {
      return false;
    }
    const usersJson = await usersRes.json();
    const match = (usersJson?.users || []).find(
      (u) => String(u.email || "").toLowerCase() === demoEmail.toLowerCase(),
    );
    if (!match?.id) {
      return false;
    }
    const delRes = await fetch(
      `${baseUrl}/api/admin/users?userId=${encodeURIComponent(match.id)}`,
      { method: "DELETE", headers: { Cookie: cookie } },
    );
    return delRes.ok;
  } catch {
    return false;
  }
}

export async function recordDemoScenes({ baseUrlOverride } = {}) {
  loadDotEnvIfNeeded();
  ensureDir(SCENES_DIR);
  ensureDir(RAW_VIDEOS_DIR);
  await ensurePlaywrightFfmpeg();

  const baseUrl = (
    baseUrlOverride ||
    process.env.DEMO_VIDEO_BASE_URL ||
    DEFAULT_BASE_URL
  ).replace(/\/+$/, "");

  const storyboard = validateVideoStoryboard(loadStoryboardSync());
  const durationsPath = path.join(WORK_DIR, "audio", "durations.json");
  const durations = fs.existsSync(durationsPath)
    ? JSON.parse(fs.readFileSync(durationsPath, "utf8"))
    : {};

  const targetFor = (sceneId) => Number(durations?.[sceneId]?.durationSec || 16);
  const speechFor = (sceneId) =>
    Number(durations?.[sceneId]?.speechDurationSec || Math.max(8, targetFor(sceneId) - 0.7));

  const uniqueTag = Math.floor(Date.now() / 1000).toString(36);
  const demoEmail = `maya.video.${uniqueTag}@example.com`;
  const demoName = "Maya Vermeulen";
  const demoPass = "CohabsDemo2026!";

  console.log(`Recording live resident + admin flow on ${baseUrl} (${demoEmail})...`);

  const browser = await chromium.launch({
    executablePath: resolveChromeExecutable(),
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });

  const manifest = {
    baseUrl,
    demoEmail,
    recordedAt: new Date().toISOString(),
    scenes: {},
  };

  const mobileContext = await browser.newContext({
    viewport: { width: 414, height: 896 },
    deviceScaleFactor: 1,
    permissions: ["clipboard-read", "clipboard-write", "notifications"],
    recordVideo: {
      dir: RAW_VIDEOS_DIR,
      size: { width: 414, height: 896 },
    },
  });

  try {
    // ---------------------------------------------------------
    // SCENE 1: /signup -> auto redirect /onboarding (cue-synced)
    // ---------------------------------------------------------
    {
      const sceneId = "scene-01";
      const s = speechFor(sceneId);
      const { page, readyOffsetSec, actionStartMs } = await openScenePage(
        mobileContext,
        baseUrl,
        "/signup",
      );
      await waitUntilCue(actionStartMs, s * 0.08);
      await touchType(page, page.locator("#name"), demoName, { delay: 34 });
      await waitUntilCue(actionStartMs, s * 0.28);
      await touchType(page, page.locator("#email"), demoEmail, { delay: 24 });
      await waitUntilCue(actionStartMs, s * 0.48);
      await touchType(page, page.locator("#password"), demoPass, { delay: 24 });
      await waitUntilCue(actionStartMs, s * 0.65);
      await touchClick(page, page.getByRole("button", { name: /Create account/i }));
      await page.waitForURL(/\/onboarding/, { timeout: 20000 }).catch(() => {});
      await paceRemaining(actionStartMs, readyOffsetSec, targetFor(sceneId));
      const saved = await closeAndSaveScene(page, sceneId);
      manifest.scenes[sceneId] = { ...saved, kind: "mobile", readyOffsetSec };
      console.log(`  [1/9] ${sceneId} recorded (${saved.rawDurationSec.toFixed(2)}s raw, skip=${readyOffsetSec.toFixed(2)}s)`);
    }

    // ---------------------------------------------------------
    // SCENE 2: /onboarding (4-step wizard + Alfred Picks, cue-synced)
    // ---------------------------------------------------------
    {
      const sceneId = "scene-02";
      const s = speechFor(sceneId);
      const { page, readyOffsetSec, actionStartMs } = await openScenePage(
        mobileContext,
        baseUrl,
        "/onboarding",
      );
      await waitUntilCue(actionStartMs, s * 0.06);
      await touchClick(page, page.getByRole("button", { name: /Board games/i }));
      await waitUntilCue(actionStartMs, s * 0.24);
      await touchClick(
        page,
        page.getByRole("button", { name: /Next: Something New to Try/i }),
      );
      await waitUntilCue(actionStartMs, s * 0.34);

      await touchClick(page, page.getByRole("button", { name: /Pottery|Padel/i }));
      await waitUntilCue(actionStartMs, s * 0.48);
      await touchClick(page, page.getByRole("button", { name: /Next: Preferences/i }));
      await waitUntilCue(actionStartMs, s * 0.56);

      await touchClick(page, page.getByRole("button", { name: /Sunday Morning/i }));
      await waitUntilCue(actionStartMs, s * 0.64);
      await touchClick(page, page.getByRole("button", { name: /Up to €15/i }));
      await waitUntilCue(actionStartMs, s * 0.71);
      await touchClick(page, page.getByRole("button", { name: /Find My Meetups/i }));
      await page
        .getByText(/Alfred's First Meetup Picks/i)
        .waitFor({ state: "visible", timeout: 15000 })
        .catch(() => {});
      await page
        .getByText(/Going · Open Chat|I'm in!/i)
        .first()
        .waitFor({ state: "visible", timeout: 12000 })
        .catch(() => {});
      await waitUntilCue(actionStartMs, s * 0.86);
      await touchClick(page, page.getByRole("button", { name: /I'm in!/i }), {
        timeout: 1200,
      });

      await paceRemaining(actionStartMs, readyOffsetSec, targetFor(sceneId));
      const saved = await closeAndSaveScene(page, sceneId);
      manifest.scenes[sceneId] = { ...saved, kind: "mobile", readyOffsetSec };
      console.log(`  [2/9] ${sceneId} recorded (${saved.rawDurationSec.toFixed(2)}s raw)`);
    }

    // ---------------------------------------------------------
    // SCENE 3: /feed -> /home -> /meetups (Chat) -> /matches (Community)
    // Synced to "...alongside the current Cohabs Feed, Home information, Chat, and Community pages."
    // ---------------------------------------------------------
    {
      const sceneId = "scene-03";
      const s = speechFor(sceneId);
      const { page, readyOffsetSec, actionStartMs } = await openScenePage(
        mobileContext,
        baseUrl,
        "/feed",
      );
      await waitUntilCue(actionStartMs, s * 0.14);
      await touchScroll(page, 380, 1200);
      await waitUntilCue(actionStartMs, s * 0.36);
      await touchScroll(page, 760, 1100);
      await waitUntilCue(actionStartMs, s * 0.61);

      // "...Feed, Home information,..."
      await touchClick(page, page.locator('nav a[href="/home"]'));
      await page.waitForURL(/\/home/, { timeout: 10000 }).catch(() => {});
      await waitUntilCue(actionStartMs, s * 0.69);
      await touchScroll(page, 280, 900);
      await waitUntilCue(actionStartMs, s * 0.78);

      // "...Chat,..."
      await touchClick(page, page.locator('nav a[href="/meetups"]'));
      await page.waitForURL(/\/meetups/, { timeout: 10000 }).catch(() => {});
      await waitUntilCue(actionStartMs, s * 0.88);

      // "...and Community pages."
      await touchClick(page, page.locator('nav a[href="/matches"]'));
      await page.waitForURL(/\/matches/, { timeout: 10000 }).catch(() => {});

      await paceRemaining(actionStartMs, readyOffsetSec, targetFor(sceneId));
      const saved = await closeAndSaveScene(page, sceneId);
      manifest.scenes[sceneId] = { ...saved, kind: "mobile", readyOffsetSec };
      console.log(`  [3/9] ${sceneId} recorded (${saved.rawDurationSec.toFixed(2)}s raw)`);
    }

    // ---------------------------------------------------------
    // SCENE 4: /matches (Alfred Planner mood/scope/time/size + 40/30/20/10 Fit Score)
    // ---------------------------------------------------------
    {
      const sceneId = "scene-04";
      const s = speechFor(sceneId);
      const { page, readyOffsetSec, actionStartMs } = await openScenePage(
        mobileContext,
        baseUrl,
        "/matches",
      );
      await waitUntilCue(actionStartMs, s * 0.08);
      await touchClick(page, page.getByRole("button", { name: /^Plan a Meetup$/i }));
      const modal = page.getByRole("dialog", { name: /Plan a meetup with Alfred/i });
      const moodInput = modal.locator("#alfred-mood-input");
      if (await moodInput.waitFor({ state: "visible", timeout: 4000 }).then(() => true).catch(() => false)) {
        await waitUntilCue(actionStartMs, s * 0.16);
        await touchType(page, moodInput, "Homemade pasta dinner & board games", { delay: 20 });

        // "...choose if you want to meet your housemates, other Cohabs members within your city, or meet virtually..."
        await waitUntilCue(actionStartMs, s * 0.30);
        await touchClick(page, modal.getByRole("button", { name: /My House/i }));
        await waitUntilCue(actionStartMs, s * 0.42);
        await touchClick(page, modal.getByRole("button", { name: /All Brussels/i }));
        await waitUntilCue(actionStartMs, s * 0.53);
        await touchClick(page, modal.getByRole("button", { name: /^Virtual$/i }));

        // "...select the time that fits you, the group size, and more."
        await waitUntilCue(actionStartMs, s * 0.63);
        await touchClick(page, modal.getByRole("button", { name: /^Sat$/i }));
        await waitUntilCue(actionStartMs, s * 0.70);
        await touchClick(page, modal.getByRole("button", { name: /6–8/i }));
        await waitUntilCue(actionStartMs, s * 0.75);
        await touchClick(page, modal.getByRole("button", { name: /Up to €15/i }));
        await waitUntilCue(actionStartMs, s * 0.79);
        await touchClick(page, modal.getByRole("button", { name: /Find Matching Meetups/i }));
        await modal.waitFor({ state: "detached", timeout: 15000 }).catch(() => {});
      }
      // "...Always explaining why each small group fits you."
      await waitUntilCue(actionStartMs, s * 0.84);
      await touchScroll(page, 420, 750);
      await touchClick(page, page.getByRole("button", { name: /How Alfred calculated/i }).first(), {
        timeout: 1800,
      });

      await paceRemaining(actionStartMs, readyOffsetSec, targetFor(sceneId));
      const saved = await closeAndSaveScene(page, sceneId);
      manifest.scenes[sceneId] = { ...saved, kind: "mobile", readyOffsetSec };
      console.log(`  [4/9] ${sceneId} recorded (${saved.rawDurationSec.toFixed(2)}s raw)`);
    }

    // ---------------------------------------------------------
    // SCENE 5: Matchmaking Algorithm Diagram (static composited slide)
    // ---------------------------------------------------------
    manifest.scenes["scene-05"] = {
      kind: "diagram",
      diagramPath: path.join(WORK_DIR, "diagrams/scene-05.png"),
      rawDurationSec: targetFor("scene-05"),
      readyOffsetSec: 0,
    };
    console.log(`  [5/9] scene-05 uses Matchmaking Algorithm diagram`);

    // ---------------------------------------------------------
    // SCENE 6: /explore?tab=clubs -> Houses -> /perks -> Tero Padel (cue-synced)
    // ---------------------------------------------------------
    {
      const sceneId = "scene-06";
      const s = speechFor(sceneId);
      const { page, readyOffsetSec, actionStartMs } = await openScenePage(
        mobileContext,
        baseUrl,
        "/explore?tab=clubs",
      );
      await waitUntilCue(actionStartMs, s * 0.28);
      await touchScroll(page, 380, 1000);
      await waitUntilCue(actionStartMs, s * 0.56);
      await touchScroll(page, 0, 500);
      await touchClick(page, page.getByRole("button", { name: /^Houses$/i }));
      await waitUntilCue(actionStartMs, s * 0.71);
      await page.goto(`${baseUrl}/perks`, { waitUntil: "domcontentloaded", timeout: 20000 });
      await waitUntilCue(actionStartMs, s * 0.80);
      const teroLink = page.locator('a[href*="tero-padel"], a:has-text("Tero Padel")').first();
      if (!(await touchClick(page, teroLink, { timeout: 3000 }))) {
        await page.goto(`${baseUrl}/perks?perk=tero-padel`, { waitUntil: "domcontentloaded" });
      }
      await waitUntilCue(actionStartMs, s * 0.90);
      await touchScroll(page, 340, 800);
      await touchClick(page, page.getByRole("button", { name: /Code:/i }), { timeout: 800 });

      await paceRemaining(actionStartMs, readyOffsetSec, targetFor(sceneId));
      const saved = await closeAndSaveScene(page, sceneId);
      manifest.scenes[sceneId] = { ...saved, kind: "mobile", readyOffsetSec };
      console.log(`  [6/9] ${sceneId} recorded (${saved.rawDurationSec.toFixed(2)}s raw)`);
    }

    // ---------------------------------------------------------
    // SCENE 7: /meetups (Lock-In, Finalize Plan, Chat & Calendar/WhatsApp)
    // ---------------------------------------------------------
    {
      const sceneId = "scene-07";
      const s = speechFor(sceneId);
      const { page, readyOffsetSec, actionStartMs } = await openScenePage(
        mobileContext,
        baseUrl,
        "/meetups",
      );
      await waitUntilCue(actionStartMs, s * 0.05);
      await touchClick(page, page.getByRole("button", { name: /^Meetups$/ }), {
        timeout: 2200,
      });
      await waitUntilCue(actionStartMs, s * 0.20);
      await touchClick(page, page.getByRole("button", { name: /Confirm Showing Up/i }), {
        timeout: 2200,
      });

      await waitUntilCue(actionStartMs, s * 0.36);
      await touchScroll(page, 420, 800);

      const chatInput = page.locator('input[placeholder*="Coordinate time"], input[placeholder*="plan"]');
      if (await chatInput.first().isVisible().catch(() => false)) {
        await touchType(page, chatInput, "Count me in — bringing dessert!", { delay: 24 });
        await wait(250);
        await chatInput.first().press("Enter");
      }

      await waitUntilCue(actionStartMs, s * 0.72);
      const calBtn = page.getByRole("button", { name: /Add to Calendar/i }).first();
      if (await calBtn.isVisible().catch(() => false)) {
        await calBtn.scrollIntoViewIfNeeded();
      }

      await paceRemaining(actionStartMs, readyOffsetSec, targetFor(sceneId));
      const saved = await closeAndSaveScene(page, sceneId);
      manifest.scenes[sceneId] = { ...saved, kind: "mobile", readyOffsetSec };
      console.log(`  [7/9] ${sceneId} recorded (${saved.rawDurationSec.toFixed(2)}s raw)`);
    }

    // ---------------------------------------------------------
    // SCENE 8: /account (Clean You -> Settings -> Meetups & Alfred -> Bell Modal)
    // ---------------------------------------------------------
    {
      const sceneId = "scene-08";
      const s = speechFor(sceneId);
      const { page, readyOffsetSec, actionStartMs } = await openScenePage(
        mobileContext,
        baseUrl,
        "/account",
      );
      await waitUntilCue(actionStartMs, s * 0.06);
      await touchScroll(page, 260, 650);
      await touchClick(page, page.getByRole("button", { name: /^Settings$/i }), {
        timeout: 2500,
      });
      await waitUntilCue(actionStartMs, s * 0.20);
      await touchScroll(page, 340, 700);
      await touchClick(
        page,
        page.getByRole("button", { name: /Alfred notifications & quiet hours/i }),
        { timeout: 2500 },
      );

      await waitUntilCue(actionStartMs, s * 0.56);
      await touchClick(
        page,
        page.getByRole("button", { name: /Preview Summary \/ Test Push/i }),
        { timeout: 2500 },
      );
      await waitUntilCue(actionStartMs, s * 0.68);
      const notifDialog = page.getByRole("dialog", { name: /Alfred Push & Summary Center/i });
      await touchClick(
        page,
        notifDialog.getByRole("button", { name: /Send Test Alfred Push/i }),
        { timeout: 2200 },
      );
      await waitUntilCue(actionStartMs, s * 0.82);
      await touchClick(
        page,
        notifDialog.getByRole("button", { name: /Daily \/ Weekly Summary/i }),
        { timeout: 2200 },
      );

      await paceRemaining(actionStartMs, readyOffsetSec, targetFor(sceneId));
      const saved = await closeAndSaveScene(page, sceneId);
      manifest.scenes[sceneId] = { ...saved, kind: "mobile", readyOffsetSec };
      console.log(`  [8/9] ${sceneId} recorded (${saved.rawDurationSec.toFixed(2)}s raw)`);
    }
  } finally {
    await mobileContext.close();
  }

  // ---------------------------------------------------------
  // SCENE 9: Desktop /admin (Community Manager Ops Health Radar)
  // ---------------------------------------------------------
  const adminScene = storyboard.scenes.find((s) => s.kind === "desktop");
  if (adminScene) {
    const adminEmail = (process.env.DEMO_ADMIN_EMAIL || "orlinzer@gmail.com").trim();
    const adminPassword = process.env.DEMO_ADMIN_PASSWORD?.trim();
    if (!adminPassword) {
      throw new Error(
        "Scene 9 (/admin) requires DEMO_ADMIN_PASSWORD or --local mode so the recorder can capture the live Community Ops Console.",
      );
    }

    const desktopContext = await browser.newContext({
      viewport: { width: 1120, height: 700 },
      deviceScaleFactor: 1,
      recordVideo: {
        dir: RAW_VIDEOS_DIR,
        size: { width: 1120, height: 700 },
      },
    });

    try {
      // Authenticate on an un-saved helper page first so Scene 9 video opens directly on /admin
      const authPage = await desktopContext.newPage();
      await authPage.goto(`${baseUrl}/login`, { waitUntil: "domcontentloaded", timeout: 25000 });
      const loginStatus = await authPage.evaluate(
        async ({ email, password }) => {
          const res = await fetch("/api/auth/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password }),
          });
          return res.status;
        },
        { email: adminEmail, password: adminPassword },
      );
      if (loginStatus !== 200) {
        throw new Error(`Admin login for Scene 9 returned HTTP ${loginStatus}`);
      }
      await authPage.close();

      const createdMs = Date.now();
      const page = await desktopContext.newPage();
      await page.addInitScript(buildTouchIndicatorScript("desktop"));
      await page.goto(`${baseUrl}/admin`, { waitUntil: "domcontentloaded", timeout: 25000 });
      await page
        .getByText(/Average stay|Active residents|Ops Health Radar/i)
        .first()
        .waitFor({ state: "visible", timeout: 15000 })
        .catch(() => {});
      await wait(900);
      await page.evaluate(() => window.__cohabsTouchDemo?.moveTo(560, 260));

      const readyOffsetSec = Math.max(0, (Date.now() - createdMs - 250) / 1000);
      const actionStartMs = Date.now();
      const s = speechFor(adminScene.id);

      await waitUntilCue(actionStartMs, s * 0.14);
      await touchClick(page, page.getByRole("button", { name: /Explain Average stay/i }), {
        timeout: 2000,
      });
      await waitUntilCue(actionStartMs, s * 0.50);
      await touchClick(page, page.getByRole("button", { name: /^Brussels$/i }), {
        timeout: 2500,
      });
      await waitUntilCue(actionStartMs, s * 0.62);
      await touchScroll(page, 380, 900, 1120);
      await waitUntilCue(actionStartMs, s * 0.78);
      await touchScroll(page, 760, 850, 1120);
      await touchClick(
        page,
        page.getByRole("button", { name: /Auto-Match Meetup/i }),
        { timeout: 2500 },
      );

      await paceRemaining(actionStartMs, readyOffsetSec, targetFor(adminScene.id));
      const saved = await closeAndSaveScene(page, adminScene.id);
      manifest.scenes[adminScene.id] = { ...saved, kind: "desktop", readyOffsetSec };
      console.log(`  [9/9] ${adminScene.id} (/admin) recorded (${saved.rawDurationSec.toFixed(2)}s raw, skip=${readyOffsetSec.toFixed(2)}s)`);
    } finally {
      await desktopContext.close();
    }
  }

  await browser.close();

  const cleanedUp = await maybeCleanupDemoUser(baseUrl, demoEmail);
  manifest.cleanedUpDemoUser = cleanedUp;

  fs.writeFileSync(
    path.join(SCENES_DIR, "recording-manifest.json"),
    JSON.stringify(manifest, null, 2),
  );
  fs.writeFileSync(
    path.join(WORK_DIR, "last-demo-user.json"),
    JSON.stringify({ email: demoEmail, name: demoName, baseUrl, cleanedUp }, null, 2),
  );

  if (cleanedUp) {
    console.log(`Cleaned up temporary demo user ${demoEmail} via admin API.`);
  } else {
    console.log(`Recorded temporary demo user: ${demoEmail} (delete anytime in /admin -> Users).`);
  }

  return manifest;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const urlIdx = process.argv.indexOf("--url");
  const baseUrlOverride = urlIdx >= 0 ? process.argv[urlIdx + 1] : undefined;
  await recordDemoScenes({ baseUrlOverride });
}
