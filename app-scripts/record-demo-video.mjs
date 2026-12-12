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

const DEMO_POLISH_SCRIPT = `
(() => {
  if (window.__cohabsDemoPolishInstalled) return;
  window.__cohabsDemoPolishInstalled = true;

  const style = document.createElement('style');
  style.textContent = \`
    *::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
    * { scrollbar-width: none !important; }
    @keyframes cohabsTapRipple {
      0% { transform: translate(-50%, -50%) scale(0.35); opacity: 0.9; }
      100% { transform: translate(-50%, -50%) scale(1.9); opacity: 0; }
    }
  \`;
  document.documentElement.appendChild(style);

  window.addEventListener('pointerdown', (e) => {
    const dot = document.createElement('div');
    dot.style.cssText = \`
      position: fixed;
      left: \${e.clientX}px;
      top: \${e.clientY}px;
      width: 34px;
      height: 34px;
      border-radius: 9999px;
      background: rgba(189, 209, 255, 0.72);
      border: 2px solid #141413;
      pointer-events: none;
      z-index: 2147483647;
      animation: cohabsTapRipple 480ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
    \`;
    document.body.appendChild(dot);
    setTimeout(() => dot.remove(), 520);
  }, { capture: true, passive: true });
})();
`;

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function smoothScroll(page, targetY, durationMs = 1100) {
  await page.evaluate(
    async ({ y, dur }) => {
      const startY = window.scrollY;
      const steps = 18;
      const stepMs = dur / steps;
      for (let i = 1; i <= steps; i += 1) {
        const t = i / steps;
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        window.scrollTo(0, Math.round(startY + (y - startY) * ease));
        await new Promise((r) => setTimeout(r, stepMs));
      }
    },
    { y: targetY, dur: durationMs },
  );
}

async function safeClick(locator, { timeout = 4000 } = {}) {
  try {
    await locator.first().waitFor({ state: "visible", timeout });
    await locator.first().scrollIntoViewIfNeeded();
    await wait(180);
    await locator.first().click();
    return true;
  } catch {
    return false;
  }
}

async function paceRemaining(actionStartMs, readyOffsetSec, targetDurationSec) {
  const recordedElapsedSec = (Date.now() - actionStartMs) / 1000;
  // Leave video roughly matching audio length (slightly over is fine, compositor trims/paces cleanly).
  const remainingSec = targetDurationSec - recordedElapsedSec;
  if (remainingSec > 0.2) {
    await wait(Math.round(remainingSec * 1000));
  } else {
    await wait(300);
  }
  return readyOffsetSec;
}

async function openScenePage(context, baseUrl, routePath) {
  const createdMs = Date.now();
  const page = await context.newPage();
  await page.addInitScript(DEMO_POLISH_SCRIPT);
  await page.goto(`${baseUrl}${routePath}`, { waitUntil: "domcontentloaded", timeout: 25000 });
  await page.waitForTimeout(700);
  // Keep 0.25s lead-in before route is settled so there are zero blank loading frames.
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

  const targetFor = (scene) => Number(durations?.[scene.id]?.durationSec || 12);

  const uniqueTag = Math.floor(Date.now() / 1000).toString(36);
  const demoEmail = `maya.video.${uniqueTag}@example.com`;
  const demoName = "Maya Vermeulen";
  const demoPass = "CohabsDemo2026!";

  console.log(`Recording live resident flow on ${baseUrl} (${demoEmail})...`);

  const browser = await chromium.launch({
    executablePath: resolveChromeExecutable(),
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });

  const context = await browser.newContext({
    viewport: { width: 414, height: 896 },
    deviceScaleFactor: 1,
    permissions: ["clipboard-read", "clipboard-write", "notifications"],
    recordVideo: {
      dir: RAW_VIDEOS_DIR,
      size: { width: 414, height: 896 },
    },
  });

  const manifest = {
    baseUrl,
    demoEmail,
    recordedAt: new Date().toISOString(),
    scenes: {},
  };

  try {
    // ---------------------------------------------------------
    // SCENE 1: /signup -> auto redirect /onboarding
    // ---------------------------------------------------------
    {
      const scene = storyboard.scenes[0];
      const { page, readyOffsetSec, actionStartMs } = await openScenePage(
        context,
        baseUrl,
        scene.route,
      );
      await wait(900);
      await page.locator("#name").click();
      await page.locator("#name").pressSequentially(demoName, { delay: 35 });
      await wait(350);
      await page.locator("#email").click();
      await page.locator("#email").pressSequentially(demoEmail, { delay: 25 });
      await wait(350);
      await page.locator("#password").click();
      await page.locator("#password").pressSequentially(demoPass, { delay: 25 });
      await wait(500);
      await safeClick(page.getByRole("button", { name: /Create account/i }));
      await page.waitForURL(/\/onboarding/, { timeout: 20000 }).catch(() => {});
      await wait(1200);
      await paceRemaining(actionStartMs, readyOffsetSec, targetFor(scene));
      const saved = await closeAndSaveScene(page, scene.id);
      manifest.scenes[scene.id] = { ...saved, readyOffsetSec };
      console.log(`  [1/7] ${scene.id} recorded (${saved.rawDurationSec.toFixed(2)}s raw, skip=${readyOffsetSec.toFixed(2)}s)`);
    }

    // ---------------------------------------------------------
    // SCENE 2: /onboarding (4-step wizard + live Gemini match)
    // ---------------------------------------------------------
    {
      const scene = storyboard.scenes[1];
      const { page, readyOffsetSec, actionStartMs } = await openScenePage(
        context,
        baseUrl,
        "/onboarding",
      );
      await wait(900);
      // Step 1: toggle/highlight an extra interest chip, then continue
      await safeClick(page.getByRole("button", { name: /Board games/i }));
      await wait(450);
      await safeClick(
        page.getByRole("button", { name: /Next: Something New to Try/i }),
      );
      await wait(950);

      // Step 2: pick Want to Try chip
      await safeClick(page.getByRole("button", { name: /Ceramic/i }));
      await wait(450);
      await safeClick(page.getByRole("button", { name: /Next: Availability/i }));
      await wait(950);

      // Step 3: toggle Sunday Morning & run Gemini matcher
      await safeClick(page.getByRole("button", { name: /Sun Morn/i }));
      await wait(450);
      await safeClick(page.getByRole("button", { name: /Find My Meetups/i }));
      await page
        .getByText(/Alfred's First Meetup Picks/i)
        .waitFor({ state: "visible", timeout: 15000 })
        .catch(() => {});
      await page
        .getByText(/Going · Open Chat|I'm in!/i)
        .first()
        .waitFor({ state: "visible", timeout: 12000 })
        .catch(() => {});
      await wait(650);
      await safeClick(page.getByRole("button", { name: /I'm in!/i }).first(), {
        timeout: 1200,
      });
      await wait(1100);

      await paceRemaining(actionStartMs, readyOffsetSec, targetFor(scene));
      const saved = await closeAndSaveScene(page, scene.id);
      manifest.scenes[scene.id] = { ...saved, readyOffsetSec };
      console.log(`  [2/7] ${scene.id} recorded (${saved.rawDurationSec.toFixed(2)}s raw)`);
    }

    // ---------------------------------------------------------
    // SCENE 3: /feed -> /home (Native 5-Tab App & Door Unlock)
    // ---------------------------------------------------------
    {
      const scene = storyboard.scenes[2];
      const { page, readyOffsetSec, actionStartMs } = await openScenePage(
        context,
        baseUrl,
        "/feed",
      );
      await wait(1100);
      await smoothScroll(page, 460, 1200);
      await wait(900);
      await safeClick(page.locator('a[href="/home"]'));
      await page.waitForURL(/\/home/, { timeout: 10000 }).catch(() => {});
      await wait(1100);
      await safeClick(page.getByRole("button", { name: /Unlock door/i }));
      await wait(1100);
      await smoothScroll(page, 420, 1300);
      await wait(900);
      await smoothScroll(page, 820, 1100);
      await wait(700);

      await paceRemaining(actionStartMs, readyOffsetSec, targetFor(scene));
      const saved = await closeAndSaveScene(page, scene.id);
      manifest.scenes[scene.id] = { ...saved, readyOffsetSec };
      console.log(`  [3/7] ${scene.id} recorded (${saved.rawDurationSec.toFixed(2)}s raw)`);
    }

    // ---------------------------------------------------------
    // SCENE 4: /matches (Alfred Planner + 40/30/20/10 Fit Score)
    // ---------------------------------------------------------
    {
      const scene = storyboard.scenes[3];
      const { page, readyOffsetSec, actionStartMs } = await openScenePage(
        context,
        baseUrl,
        "/matches",
      );
      await wait(900);
      await safeClick(page.getByRole("button", { name: /Alfred Availability Check-In/i }));
      await wait(800);
      const moodInput = page.locator("#alfred-mood-input");
      if (await moodInput.isVisible().catch(() => false)) {
        await moodInput.click();
        await moodInput.fill("Homemade pasta dinner & board games");
        await wait(350);
        await safeClick(page.getByRole("button", { name: /All Brussels/i }));
        await wait(250);
        await safeClick(page.getByRole("button", { name: /^Virtual$/i }));
        await wait(250);
        await safeClick(page.getByRole("button", { name: /6–8/i }));
        await wait(350);
        await safeClick(page.getByRole("button", { name: /Find Matching Meetups/i }));
        await wait(2200);
      }
      await smoothScroll(page, 420, 1000);
      await wait(500);
      await safeClick(page.getByRole("button", { name: /How Alfred calculated/i }).first());
      await wait(1200);
      // Join a dinner/food meetup if visible so Scene 6 showcases HelloFresh split cleanly
      const dinnerJoinBtn = page
        .locator("div.flex.flex-col")
        .filter({ hasText: /Dinner Kit|Ramen|Pasta|Dinner|Cooking|Taco|Food|Brunch/i })
        .getByRole("button", { name: /^I'm In$/i })
        .first();
      if (!(await safeClick(dinnerJoinBtn, { timeout: 1800 }))) {
        await safeClick(page.getByRole("button", { name: /^I'm In$/i }).first(), {
          timeout: 1800,
        });
      }
      await wait(700);

      await paceRemaining(actionStartMs, readyOffsetSec, targetFor(scene));
      const saved = await closeAndSaveScene(page, scene.id);
      manifest.scenes[scene.id] = { ...saved, readyOffsetSec };
      console.log(`  [4/7] ${scene.id} recorded (${saved.rawDurationSec.toFixed(2)}s raw)`);
    }

    // ---------------------------------------------------------
    // SCENE 5: /explore?tab=clubs -> Houses -> /perks -> Tero Padel
    // ---------------------------------------------------------
    {
      const scene = storyboard.scenes[4];
      const { page, readyOffsetSec, actionStartMs } = await openScenePage(
        context,
        baseUrl,
        "/explore?tab=clubs",
      );
      await wait(900);
      await smoothScroll(page, 360, 1000);
      await wait(600);
      await smoothScroll(page, 0, 500);
      await safeClick(page.getByRole("button", { name: /^Houses$/i }));
      await wait(1100);
      await page.goto(`${baseUrl}/perks`, { waitUntil: "domcontentloaded", timeout: 20000 });
      await wait(1000);
      await smoothScroll(page, 380, 900);
      await wait(500);
      const teroLink = page.locator('a[href*="tero_padel"], a:has-text("Tero Padel")').first();
      if (!(await safeClick(teroLink, { timeout: 3000 }))) {
        await page.goto(`${baseUrl}/perks?perk=perk_tero_padel`, { waitUntil: "domcontentloaded" });
      }
      await wait(1100);
      await safeClick(page.getByRole("button", { name: /Code:/i }));
      await wait(900);

      await paceRemaining(actionStartMs, readyOffsetSec, targetFor(scene));
      const saved = await closeAndSaveScene(page, scene.id);
      manifest.scenes[scene.id] = { ...saved, readyOffsetSec };
      console.log(`  [5/7] ${scene.id} recorded (${saved.rawDurationSec.toFixed(2)}s raw)`);
    }

    // ---------------------------------------------------------
    // SCENE 6: /meetups (Lock-In, Live Chat, Dinner Box Split)
    // ---------------------------------------------------------
    {
      const scene = storyboard.scenes[5];
      const { page, readyOffsetSec, actionStartMs } = await openScenePage(
        context,
        baseUrl,
        "/meetups",
      );
      await wait(900);
      await safeClick(page.getByRole("button", { name: /Confirm Showing Up/i }).first(), {
        timeout: 2200,
      });
      await wait(700);

      // Scroll cleanly to the Cohabs HelloFresh Kit dinner split section if present
      const kitAnchor = page
        .getByText(/Cohabs HelloFresh Kit|Cohabs Dinner Box|Choose dinner kit recipe/i)
        .first();
      if (await kitAnchor.isVisible().catch(() => false)) {
        await kitAnchor.scrollIntoViewIfNeeded();
        await wait(550);
      } else {
        await smoothScroll(page, 620, 900);
      }

      // Enable HelloFresh kit if button exists on food meetup, then switch mode to Cohabs Dinner Box
      await safeClick(page.getByRole("button", { name: /Add Cohabs HelloFresh/i }).first(), {
        timeout: 1200,
      });
      await wait(550);
      await safeClick(page.getByRole("button", { name: /Cohabs Dinner Box/i }).first(), {
        timeout: 1800,
      });
      await wait(900);

      const chatInput = page.locator('input[placeholder*="Coordinate time"], input[placeholder*="plan"]').first();
      if (await chatInput.isVisible().catch(() => false)) {
        await chatInput.scrollIntoViewIfNeeded();
        await chatInput.click();
        await chatInput.pressSequentially("I'm bringing homemade chili oil!", { delay: 24 });
        await wait(300);
        await chatInput.press("Enter");
        await wait(900);
      }

      await paceRemaining(actionStartMs, readyOffsetSec, targetFor(scene));
      const saved = await closeAndSaveScene(page, scene.id);
      manifest.scenes[scene.id] = { ...saved, readyOffsetSec };
      console.log(`  [6/7] ${scene.id} recorded (${saved.rawDurationSec.toFixed(2)}s raw)`);
    }

    // ---------------------------------------------------------
    // SCENE 7: /account + Bell Modal (Quiet Hours, Test Push, Summary)
    // ---------------------------------------------------------
    {
      const scene = storyboard.scenes[6];
      const { page, readyOffsetSec, actionStartMs } = await openScenePage(
        context,
        baseUrl,
        "/account",
      );
      await wait(900);
      await smoothScroll(page, 440, 900);
      await wait(600);
      await smoothScroll(page, 880, 900);
      await wait(700);

      await safeClick(
        page.getByRole("button", { name: /Preview Summary \/ Test Push/i }),
        { timeout: 2500 },
      );
      await wait(900);
      await safeClick(page.getByRole("button", { name: /Send Test Alfred Push/i }), {
        timeout: 2200,
      });
      await wait(1100);
      await safeClick(page.getByRole("button", { name: /Daily \/ Weekly Summary/i }), {
        timeout: 2200,
      });
      await wait(1300);

      await paceRemaining(actionStartMs, readyOffsetSec, targetFor(scene));
      const saved = await closeAndSaveScene(page, scene.id);
      manifest.scenes[scene.id] = { ...saved, readyOffsetSec };
      console.log(`  [7/7] ${scene.id} recorded (${saved.rawDurationSec.toFixed(2)}s raw)`);
    }
  } finally {
    await context.close();
    await browser.close();
  }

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
