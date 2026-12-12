import fs from "node:fs";
import path from "node:path";
import { composePitchVideo } from "./compose-demo-video.mjs";
import { ensurePhoneFrameAssets } from "./fetch-phone-frame.mjs";
import { generateAllNarration } from "./generate-video-narration.mjs";
import { recordDemoScenes } from "./record-demo-video.mjs";
import { DEFAULT_BASE_URL, DEFAULT_OUT_MP4, WORK_DIR } from "./video-utils.mjs";

function printHelp() {
  console.log(`Usage: ./run.sh generate-video [options]

Automated pitch video generator (Playwright + Gemini TTS + ffmpeg).
Drives the new-resident flow in data/VIDEO_STORYBOARD.json (no /pitch page)
and outputs a 16:9 1080p MP4 framed inside a titanium phone mockup with bold captions.

Options:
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

  console.log("1/4 Checking calibrated phone frame assets...");
  await ensurePhoneFrameAssets();

  console.log("2/4 Generating Gemini TTS voiceover tracks...");
  await generateAllNarration({
    voiceOverride: opts.voice,
    force: opts.forceTts,
    skipTts: opts.skipTts,
  });

  if (opts.skipRecord) {
    console.log("3/4 Skipping Playwright screen capture (--skip-record).");
  } else {
    console.log("3/4 Recording live Playwright mobile scenes...");
    await recordDemoScenes({ baseUrlOverride: opts.url });
  }

  console.log("4/4 Compositing 16:9 framed video with bold editorial captions...");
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
