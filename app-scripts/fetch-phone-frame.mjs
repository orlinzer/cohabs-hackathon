import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import {
  ASSETS_DIR,
  DESKTOP_FRAME_PNG,
  PHONE_FRAME_PNG,
  PHONE_FRAME_SVG,
  PHONE_MASK_PNG,
  WORK_DIR,
  ensureDir,
  resolveChromeExecutable,
} from "./video-utils.mjs";

// Phone frame geometry calibrated cleanly to 390x844 mobile aspect ratio (414x896 screen).
export const FRAME_GEOMETRY = {
  frameWidth: 474,
  frameHeight: 956,
  screenX: 30,
  screenY: 30,
  screenWidth: 414,
  screenHeight: 896,
  screenRadius: 46,
};

// Desktop browser frame geometry for Scene 9 (/admin): 1120x700 viewport inside 1160x764 bezel.
export const DESKTOP_FRAME_GEOMETRY = {
  frameWidth: 1160,
  frameHeight: 764,
  screenX: 20,
  screenY: 48,
  screenWidth: 1120,
  screenHeight: 700,
  outerRadius: 20,
};

async function tryDownloadWikimediaFrame() {
  ensureDir(WORK_DIR);
  const targetPath = path.join(WORK_DIR, "source-wikimedia-iphone.svg");
  if (fs.existsSync(targetPath) && fs.statSync(targetPath).size > 1000) {
    return targetPath;
  }

  try {
    const apiUrl =
      "https://commons.wikimedia.org/w/api.php?action=query&titles=File:IPhone_16_Pro_Vector.svg&prop=imageinfo&iiprop=url&format=json";
    const metaRes = await fetch(apiUrl, {
      headers: {
        "User-Agent": "CohabsMeetupsDemoGenerator/1.0 (https://github.com/orlinzer/cohabs-hackathon)",
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!metaRes.ok) {
      return null;
    }
    const metaJson = await metaRes.json();
    const pages = metaJson?.query?.pages ? Object.values(metaJson.query.pages) : [];
    const fileUrl = pages?.[0]?.imageinfo?.[0]?.url;
    if (!fileUrl) {
      return null;
    }
    const svgRes = await fetch(fileUrl, {
      headers: {
        "User-Agent": "CohabsMeetupsDemoGenerator/1.0 (https://github.com/orlinzer/cohabs-hackathon)",
      },
      signal: AbortSignal.timeout(10000),
    });
    if (!svgRes.ok) {
      return null;
    }
    const svgText = await svgRes.text();
    if (svgText.includes("<svg")) {
      fs.writeFileSync(targetPath, svgText, "utf8");
      console.log(`Downloaded reference Wikimedia SVG frame -> ${path.relative(process.cwd(), targetPath)}`);
      return targetPath;
    }
  } catch (err) {
    console.warn(`Wikimedia frame download skipped (${err instanceof Error ? err.message : "offline"}); using calibrated titanium SVG.`);
  }
  return null;
}

function buildCalibratedPhoneFrameSvg() {
  const { frameWidth, frameHeight, screenX, screenY, screenWidth, screenHeight, screenRadius } =
    FRAME_GEOMETRY;

  // Outer bezel sits around (14, 14) -> (446 x 928) with crisp titanium gradient & transparent screen aperture.
  const outerX = 14;
  const outerY = 14;
  const outerW = frameWidth - 28;
  const outerH = frameHeight - 28;
  const outerRx = 60;

  // Inner metallic chamfer path via evenodd fill-rule so the screen aperture stays 100% transparent.
  const outerRoundedRect = `M ${outerX + outerRx} ${outerY} H ${outerX + outerW - outerRx} A ${outerRx} ${outerRx} 0 0 1 ${outerX + outerW} ${outerY + outerRx} V ${outerY + outerH - outerRx} A ${outerRx} ${outerRx} 0 0 1 ${outerX + outerW - outerRx} ${outerY + outerH} H ${outerX + outerRx} A ${outerRx} ${outerRx} 0 0 1 ${outerX} ${outerY + outerH - outerRx} V ${outerY + outerRx} A ${outerRx} ${outerRx} 0 0 1 ${outerX + outerRx} ${outerY} Z`;
  const innerCutout = `M ${screenX + screenRadius} ${screenY} H ${screenX + screenWidth - screenRadius} A ${screenRadius} ${screenRadius} 0 0 1 ${screenX + screenWidth} ${screenY + screenRadius} V ${screenY + screenHeight - screenRadius} A ${screenRadius} ${screenRadius} 0 0 1 ${screenX + screenWidth - screenRadius} ${screenY + screenHeight} H ${screenX + screenRadius} A ${screenRadius} ${screenRadius} 0 0 1 ${screenX} ${screenY + screenHeight - screenRadius} V ${screenY + screenRadius} A ${screenRadius} ${screenRadius} 0 0 1 ${screenX + screenRadius} ${screenY} Z`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${frameWidth}" height="${frameHeight}" viewBox="0 0 ${frameWidth} ${frameHeight}" fill="none">
  <defs>
    <linearGradient id="titaniumOuter" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#343330"/>
      <stop offset="45%" stop-color="#1E1D1B"/>
      <stop offset="100%" stop-color="#2E2C29"/>
    </linearGradient>
    <linearGradient id="rimHighlight" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#6F6B64" stop-opacity="0.7"/>
      <stop offset="50%" stop-color="#A8A196" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#5B5751" stop-opacity="0.7"/>
    </linearGradient>
    <filter id="softShadow" x="-8%" y="-5%" width="116%" height="112%">
      <feDropShadow dx="0" dy="8" stdDeviation="7" flood-color="#141413" flood-opacity="0.28"/>
    </filter>
  </defs>

  <!-- Hardware side buttons -->
  <rect x="8" y="190" width="6" height="40" rx="3" fill="#3B3936"/>
  <rect x="8" y="254" width="6" height="68" rx="3" fill="#3B3936"/>
  <rect x="8" y="336" width="6" height="68" rx="3" fill="#3B3936"/>
  <rect x="${frameWidth - 14}" y="274" width="6" height="92" rx="3" fill="#3B3936"/>

  <!-- Outer drop shadow + Titanium bezel with transparent rounded screen hole -->
  <g filter="url(#softShadow)">
    <path d="${outerRoundedRect} ${innerCutout}" fill="url(#titaniumOuter)" fill-rule="evenodd"/>
  </g>

  <!-- Subtle outer chamfer edge -->
  <rect x="${outerX + 1}" y="${outerY + 1}" width="${outerW - 2}" height="${outerH - 2}" rx="${outerRx - 1}" stroke="url(#rimHighlight)" stroke-width="1.5"/>

  <!-- Inner black glass bezel lip around screen -->
  <rect x="${screenX - 1}" y="${screenY - 1}" width="${screenWidth + 2}" height="${screenHeight + 2}" rx="${screenRadius + 1}" stroke="#0B0B0A" stroke-width="2.5"/>

  <!-- Top speaker slot tucked neatly inside top bezel rim (never obscures app header) -->
  <rect x="${Math.round(frameWidth / 2 - 34)}" y="19" width="68" height="5" rx="2.5" fill="#4B4843"/>
  <circle cx="${Math.round(frameWidth / 2 + 52)}" cy="21.5" r="3" fill="#2A3A4A"/>

  <!-- Bottom subtle home indicator bar -->
  <rect x="${Math.round(frameWidth / 2 - 60)}" y="${screenY + screenHeight - 11}" width="120" height="4" rx="2" fill="#141413" fill-opacity="0.24"/>
</svg>
`;
}

function buildScreenMaskSvg() {
  const { frameWidth, frameHeight, screenX, screenY, screenWidth, screenHeight, screenRadius } =
    FRAME_GEOMETRY;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${frameWidth}" height="${frameHeight}" viewBox="0 0 ${frameWidth} ${frameHeight}">
  <rect x="0" y="0" width="${frameWidth}" height="${frameHeight}" fill="#000000"/>
  <rect x="${screenX}" y="${screenY}" width="${screenWidth}" height="${screenHeight}" rx="${screenRadius}" fill="#FFFFFF"/>
</svg>
`;
}

function buildDesktopFrameSvg() {
  const { frameWidth, frameHeight, screenX, screenY, screenWidth, screenHeight, outerRadius } =
    DESKTOP_FRAME_GEOMETRY;
  const outerRect = `M ${outerRadius} 6 H ${frameWidth - outerRadius} A ${outerRadius} ${outerRadius} 0 0 1 ${frameWidth - 6} ${6 + outerRadius} V ${frameHeight - outerRadius - 6} A ${outerRadius} ${outerRadius} 0 0 1 ${frameWidth - outerRadius - 6} ${frameHeight - 6} H ${outerRadius + 6} A ${outerRadius} ${outerRadius} 0 0 1 6 ${frameHeight - outerRadius - 6} V ${6 + outerRadius} A ${outerRadius} ${outerRadius} 0 0 1 ${outerRadius + 6} 6 Z`;
  const cutout = `M ${screenX} ${screenY} H ${screenX + screenWidth} V ${screenY + screenHeight} H ${screenX} Z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${frameWidth}" height="${frameHeight}" viewBox="0 0 ${frameWidth} ${frameHeight}" fill="none">
  <defs>
    <filter id="deskShadow" x="-4%" y="-4%" width="108%" height="110%">
      <feDropShadow dx="0" dy="8" stdDeviation="6" flood-color="#141413" flood-opacity="0.20"/>
    </filter>
  </defs>
  <g filter="url(#deskShadow)">
    <path d="${outerRect} ${cutout}" fill="#1E1D1B" fill-rule="evenodd"/>
  </g>
  <rect x="6" y="6" width="${frameWidth - 12}" height="${frameHeight - 12}" rx="${outerRadius}" stroke="#141413" stroke-width="2"/>
  <circle cx="32" cy="27" r="6" fill="#E46747"/>
  <circle cx="52" cy="27" r="6" fill="#E7C873"/>
  <circle cx="72" cy="27" r="6" fill="#82C99B"/>
  <rect x="380" y="15" width="400" height="24" rx="12" fill="#2F2D2A"/>
  <text x="580" y="31" text-anchor="middle" fill="#D9DFEA" font-family="Liberation Sans, DejaVu Sans, sans-serif" font-size="12" font-weight="700">cohabs.com/admin · Community Ops Radar</text>
</svg>
`;
}

async function renderSvgToPng(browser, svgMarkup, outPngPath, width, height) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
  });
  await page.setContent(
    `<!DOCTYPE html><html><body style="margin:0;padding:0;background:transparent;overflow:hidden;">${svgMarkup}</body></html>`,
  );
  await page.screenshot({
    path: outPngPath,
    omitBackground: true,
  });
  await page.close();
}

export async function ensurePhoneFrameAssets({ force = false } = {}) {
  ensureDir(ASSETS_DIR);
  await tryDownloadWikimediaFrame();

  if (
    !force &&
    fs.existsSync(PHONE_FRAME_SVG) &&
    fs.existsSync(PHONE_FRAME_PNG) &&
    fs.existsSync(PHONE_MASK_PNG) &&
    fs.existsSync(DESKTOP_FRAME_PNG)
  ) {
    return {
      svgPath: PHONE_FRAME_SVG,
      framePngPath: PHONE_FRAME_PNG,
      maskPngPath: PHONE_MASK_PNG,
      desktopFramePngPath: DESKTOP_FRAME_PNG,
      geometry: FRAME_GEOMETRY,
      desktopGeometry: DESKTOP_FRAME_GEOMETRY,
    };
  }

  const frameSvg = buildCalibratedPhoneFrameSvg();
  const maskSvg = buildScreenMaskSvg();
  const desktopSvg = buildDesktopFrameSvg();
  fs.writeFileSync(PHONE_FRAME_SVG, frameSvg, "utf8");

  const browser = await chromium.launch({
    executablePath: resolveChromeExecutable(),
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });

  try {
    await renderSvgToPng(
      browser,
      frameSvg,
      PHONE_FRAME_PNG,
      FRAME_GEOMETRY.frameWidth,
      FRAME_GEOMETRY.frameHeight,
    );
    await renderSvgToPng(
      browser,
      maskSvg,
      PHONE_MASK_PNG,
      FRAME_GEOMETRY.frameWidth,
      FRAME_GEOMETRY.frameHeight,
    );
    await renderSvgToPng(
      browser,
      desktopSvg,
      DESKTOP_FRAME_PNG,
      DESKTOP_FRAME_GEOMETRY.frameWidth,
      DESKTOP_FRAME_GEOMETRY.frameHeight,
    );
  } finally {
    await browser.close();
  }

  return {
    svgPath: PHONE_FRAME_SVG,
    framePngPath: PHONE_FRAME_PNG,
    maskPngPath: PHONE_MASK_PNG,
    desktopFramePngPath: DESKTOP_FRAME_PNG,
    geometry: FRAME_GEOMETRY,
    desktopGeometry: DESKTOP_FRAME_GEOMETRY,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const force = process.argv.includes("--force");
  const res = await ensurePhoneFrameAssets({ force });
  console.log("Phone frame assets ready:", {
    svgPath: path.relative(process.cwd(), res.svgPath),
    framePngPath: path.relative(process.cwd(), res.framePngPath),
    maskPngPath: path.relative(process.cwd(), res.maskPngPath),
    geometry: res.geometry,
  });
}
