import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import { composePitchVideo } from "./compose-demo-video.mjs";
import { ensurePhoneFrameAssets } from "./fetch-phone-frame.mjs";
import { generateAllNarration } from "./generate-video-narration.mjs";
import { recordDemoScenes } from "./record-demo-video.mjs";
import { renderMatchmakingDiagrams } from "./render-matchmaking-diagram.mjs";
import {
  DEFAULT_BASE_URL,
  DEFAULT_OUT_MP4,
  ROOT_DIR,
  WORK_DIR,
  execFileAsync,
  loadDotEnvIfNeeded,
} from "./video-utils.mjs";

function printHelp() {
  console.log(`Usage: ./run.sh generate-video [options]

Automated 2:30 (150s) pitch video generator (Playwright + Gemini TTS + ffmpeg).
Drives the full resident + Community Ops journey in data/VIDEO_STORYBOARD.json
(with touch finger indicators, Matchmaking Algorithm diagram, live /admin, and zero /pitch)
and outputs a 16:9 1080p MP4 into gitignored out/.

Options:
  --local             Self-contained local mode: start Docker db, migrate, seed local admin,
                      boot Next.js production server on 127.0.0.1:3105, record all 9 scenes, stop cleanly
  --url <baseUrl>     Target app URL (default: ${DEFAULT_BASE_URL})
  --out <path>        Output MP4 path (default: out/cohabs-meetups-pitch-demo.mp4)
  --voice <name>      Gemini TTS prebuilt voice (default from storyboard: Kore)
  --skip-tts          Reuse cached WAV narration in out/video-work/audio/
  --force-tts         Regenerate Gemini TTS audio even when text cache matches
  --skip-record       Reuse cached screen captures in out/video-work/scenes/
  --clean             Remove cached out/video-work/ artifacts before starting
  -h, --help          Show this help message
`);
}

function parseArgs(argv) {
  const opts = {
    local: false,
    url: undefined,
    out: DEFAULT_OUT_MP4,
    voice: undefined,
    skipTts: false,
    forceTts: false,
    skipRecord: false,
    clean: false,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      opts.help = true;
    } else if (arg === "--local") {
      opts.local = true;
    } else if (arg === "--skip-tts") {
      opts.skipTts = true;
    } else if (arg === "--force-tts") {
      opts.forceTts = true;
    } else if (arg === "--skip-record") {
      opts.skipRecord = true;
    } else if (arg === "--clean") {
      opts.clean = true;
    } else if (arg === "--url" && argv[i + 1]) {
      opts.url = argv[++i];
    } else if (arg === "--out" && argv[i + 1]) {
      opts.out = path.resolve(argv[++i]);
    } else if (arg === "--voice" && argv[i + 1]) {
      opts.voice = argv[++i];
    } else {
      throw new Error(`Unknown or incomplete option: ${arg}`);
    }
  }
  return opts;
}

function hashScryptPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

async function waitForHealth(baseUrl, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}/api/health`);
      if (res.ok) {
        return;
      }
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`Timed out waiting for ${baseUrl}/api/health`);
}

async function startLocalAppRuntime() {
  loadDotEnvIfNeeded();
  const dbUrl =
    process.env.DATABASE_URL?.trim() ||
    "postgresql://postgres:postgres@localhost:5432/cohabs_hackathon";
  const parsedUrl = new URL(dbUrl);
  if (parsedUrl.hostname !== "localhost" && parsedUrl.hostname !== "127.0.0.1") {
    throw new Error(
      `--local mode refuses to mutate non-local DATABASE_URL host "${parsedUrl.hostname}".`,
    );
  }

  console.log("  -> Starting Docker Compose PostgreSQL...");
  await execFileAsync("docker", ["compose", "up", "-d", "db"], { cwd: ROOT_DIR });

  for (let i = 0; i < 30; i += 1) {
    try {
      await execFileAsync(
        "docker",
        ["compose", "exec", "-T", "db", "pg_isready", "-U", "postgres"],
        { cwd: ROOT_DIR },
      );
      break;
    } catch {
      if (i === 29) {
        throw new Error("Local PostgreSQL did not become ready in time.");
      }
      await new Promise((r) => setTimeout(r, 500));
    }
  }

  console.log("  -> Applying Drizzle migrations...");
  await execFileAsync("node", ["app-scripts/migrate.mjs"], {
    cwd: ROOT_DIR,
    env: { ...process.env, DATABASE_URL: dbUrl },
  });

  const adminEmail = (process.env.INITIAL_ADMIN_EMAIL || "orlinzer@gmail.com").trim();
  const localAdminPass = "LocalDemoAdmin2026!";
  const pool = new pg.Pool({ connectionString: dbUrl });
  try {
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'admin')
       ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash, role = 'admin'`,
      ["Or Linzer", adminEmail, hashScryptPassword(localAdminPass)],
    );
  } finally {
    await pool.end();
  }

  if (!fs.existsSync(path.join(ROOT_DIR, ".next/BUILD_ID"))) {
    console.log("  -> Building Next.js production bundle (.next)...");
    await execFileAsync("npm", ["run", "build"], { cwd: ROOT_DIR });
  }

  const port = 3105;
  const localBaseUrl = `http://127.0.0.1:${port}`;
  console.log(`  -> Booting Next.js server at ${localBaseUrl}...`);
  const server = spawn(
    "npx",
    ["next", "start", "-p", String(port), "-H", "127.0.0.1"],
    {
      cwd: ROOT_DIR,
      env: {
        ...process.env,
        DATABASE_URL: dbUrl,
        COOKIE_SECURE: "false",
        DEMO_MODE: "false",
        INITIAL_ADMIN_EMAIL: adminEmail,
      },
      stdio: "ignore",
    },
  );

  await waitForHealth(localBaseUrl, 30000);
  process.env.DEMO_ADMIN_EMAIL = adminEmail;
  process.env.DEMO_ADMIN_PASSWORD = localAdminPass;

  return {
    localBaseUrl,
    cleanup: () => {
      try {
        server.kill("SIGTERM");
      } catch {
        // ignore
      }
    },
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    printHelp();
    return;
  }

  if (opts.clean && fs.existsSync(WORK_DIR)) {
    fs.rmSync(WORK_DIR, { recursive: true, force: true });
    console.log("Cleared out/video-work/ cache.");
  }

  console.log("1/5 Checking calibrated phone & desktop frame assets...");
  await ensurePhoneFrameAssets();

  console.log("2/5 Rendering Alfred Matchmaking Algorithm diagram...");
  await renderMatchmakingDiagrams();

  console.log("3/5 Generating & calibrating Gemini TTS voiceover tracks (~2:30)...");
  await generateAllNarration({
    voiceOverride: opts.voice,
    force: opts.forceTts,
    skipTts: opts.skipTts,
  });

  let localRuntime = null;
  try {
    let targetUrl = opts.url;
    if (opts.local && !opts.skipRecord) {
      console.log("4/5 Preparing self-contained local server & recording all 9 scenes...");
      localRuntime = await startLocalAppRuntime();
      targetUrl = localRuntime.localBaseUrl;
    }

    if (opts.skipRecord) {
      console.log("4/5 Skipping Playwright screen capture (--skip-record).");
    } else {
      if (!opts.local) {
        console.log("4/5 Recording live Playwright mobile + desktop scenes...");
      }
      await recordDemoScenes({ baseUrlOverride: targetUrl });
    }
  } finally {
    if (localRuntime) {
      localRuntime.cleanup();
    }
  }

  console.log("5/5 Compositing 16:9 framed + diagram + admin video with bold captions...");
  const summary = await composePitchVideo({ outPath: opts.out });

  console.log("\n=== Pitch Video Build Complete ===");
  console.log(`Output:   ${summary.outPath}`);
  console.log(`Duration: ${summary.durationSec.toFixed(2)}s`);
  console.log(`Size:     ${(summary.sizeBytes / (1024 * 1024)).toFixed(2)} MB`);
  console.log(`Video:    ${summary.video}`);
  console.log(`Audio:    ${summary.audio}`);
}

main().catch((err) => {
  console.error("generate-demo-video failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
