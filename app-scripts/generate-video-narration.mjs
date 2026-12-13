import { GoogleGenAI } from "@google/genai";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  buildGeminiTtsPrompt,
  calibrateSceneDurations,
  parsePcmMimeRate,
  validateVideoStoryboard,
} from "../src/lib/video-storyboard.ts";
import {
  WORK_DIR,
  ensureDir,
  execFileAsync,
  getMediaDurationSec,
  loadDotEnvIfNeeded,
  loadStoryboardSync,
} from "./video-utils.mjs";

const AUDIO_DIR = path.join(WORK_DIR, "audio");

function hashCacheKey(payload) {
  return crypto
    .createHash("sha256")
    .update(JSON.stringify(payload))
    .digest("hex");
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function synthesizeSceneSpeech(ai, model, voice, prompt) {
  let lastError;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: voice,
              },
            },
          },
        },
      });

      const parts = response?.candidates?.[0]?.content?.parts ?? [];
      for (const part of parts) {
        if (part?.inlineData?.data) {
          return {
            base64Data: part.inlineData.data,
            mimeType: part.inlineData.mimeType || "audio/L16;codec=pcm;rate=24000",
          };
        }
      }
      throw new Error("Gemini TTS response contained no inline audio part.");
    } catch (error) {
      lastError = error;
      if (attempt < 2) {
        await sleep(1200);
      }
    }
  }
  throw lastError;
}

async function convertToSpeechWav(rawBytes, mimeType, speechWavPath) {
  const isPcm = /pcm|l16/i.test(mimeType);
  const tempRaw = path.join(
    AUDIO_DIR,
    `${path.basename(speechWavPath, ".wav")}.raw.${isPcm ? "pcm" : "bin"}`,
  );
  fs.writeFileSync(tempRaw, rawBytes);

  try {
    const inputArgs = isPcm
      ? ["-f", "s16le", "-ar", String(parsePcmMimeRate(mimeType)), "-ac", "1", "-i", tempRaw]
      : ["-i", tempRaw];

    await execFileAsync("ffmpeg", [
      "-y",
      ...inputArgs,
      "-af",
      "loudnorm=I=-16:TP=-1.5:LRA=11",
      "-ar",
      "48000",
      "-ac",
      "2",
      "-c:a",
      "pcm_s16le",
      speechWavPath,
    ]);
  } finally {
    if (fs.existsSync(tempRaw)) {
      fs.unlinkSync(tempRaw);
    }
  }
}

async function padSpeechWav(speechWavPath, finalWavPath, tailPadSec) {
  await execFileAsync("ffmpeg", [
    "-y",
    "-i",
    speechWavPath,
    "-af",
    `apad=pad_dur=${tailPadSec.toFixed(3)}`,
    "-ar",
    "48000",
    "-ac",
    "2",
    "-c:a",
    "pcm_s16le",
    finalWavPath,
  ]);
}

export async function generateAllNarration({
  voiceOverride,
  force = false,
  skipTts = false,
} = {}) {
  loadDotEnvIfNeeded();
  ensureDir(AUDIO_DIR);

  const storyboard = validateVideoStoryboard(loadStoryboardSync());
  const voice = voiceOverride || process.env.GEMINI_TTS_VOICE || storyboard.defaultVoice;
  const model = process.env.GEMINI_TTS_MODEL || storyboard.ttsModel;
  const durationsPath = path.join(AUDIO_DIR, "durations.json");

  if (skipTts) {
    if (!fs.existsSync(durationsPath)) {
      throw new Error("--skip-tts requested, but no cached durations.json found in out/video-work/audio/.");
    }
    const existing = JSON.parse(fs.readFileSync(durationsPath, "utf8"));
    for (const scene of storyboard.scenes) {
      const wavPath = path.join(AUDIO_DIR, `${scene.id}.wav`);
      const metaPath = path.join(AUDIO_DIR, `${scene.id}.meta.json`);
      if (!fs.existsSync(wavPath) || !fs.existsSync(metaPath) || !existing[scene.id]) {
        throw new Error(`--skip-tts requested, but missing cached audio for ${scene.id}`);
      }
      const prompt = buildGeminiTtsPrompt(scene.voiceover);
      const expectedKey = hashCacheKey({ model, voice, prompt });
      const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
      if (meta.cacheKey !== expectedKey) {
        throw new Error(
          `--skip-tts refused: cached audio for ${scene.id} is stale for the current voiceover script. Re-run without --skip-tts to regenerate exact-match Gemini TTS.`,
        );
      }
    }
    console.log("Using verified-fresh cached Gemini TTS narration tracks.");
    return existing;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your-gemini-api-key-here") {
    throw new Error(
      "GEMINI_API_KEY is missing or unset. Add GEMINI_API_KEY to .env or export it before running generate-video.",
    );
  }

  const ai = new GoogleGenAI({ apiKey, apiVersion: "v1beta" });
  const speechDurations = {};

  for (let i = 0; i < storyboard.scenes.length; i += 1) {
    const scene = storyboard.scenes[i];
    const speechWavPath = path.join(AUDIO_DIR, `${scene.id}.speech.wav`);
    const metaPath = path.join(AUDIO_DIR, `${scene.id}.meta.json`);
    const prompt = buildGeminiTtsPrompt(scene.voiceover);
    const cacheKey = hashCacheKey({
      model,
      voice,
      prompt,
    });

    let cacheHit = false;
    if (!force && fs.existsSync(speechWavPath) && fs.existsSync(metaPath)) {
      try {
        const meta = JSON.parse(fs.readFileSync(metaPath, "utf8"));
        if (meta.cacheKey === cacheKey) {
          cacheHit = true;
        }
      } catch {
        cacheHit = false;
      }
    }

    if (cacheHit) {
      const sec = await getMediaDurationSec(speechWavPath);
      speechDurations[scene.id] = sec;
      console.log(`  [${i + 1}/${storyboard.scenes.length}] ${scene.id}: cached speech (${sec.toFixed(2)}s)`);
      continue;
    }

    console.log(`  [${i + 1}/${storyboard.scenes.length}] ${scene.id}: synthesizing TTS (${model}, voice=${voice})...`);
    const { base64Data, mimeType } = await synthesizeSceneSpeech(
      ai,
      model,
      voice,
      prompt,
    );
    const audioBytes = Buffer.from(base64Data, "base64");
    await convertToSpeechWav(audioBytes, mimeType, speechWavPath);

    const sec = await getMediaDurationSec(speechWavPath);
    speechDurations[scene.id] = sec;
    fs.writeFileSync(
      metaPath,
      JSON.stringify(
        {
          sceneId: scene.id,
          model,
          voice,
          mimeType,
          cacheKey,
          speechDurationSec: sec,
          generatedAt: new Date().toISOString(),
        },
        null,
        2,
      ),
    );
    console.log(`      -> speech ready (${sec.toFixed(2)}s)`);

    if (i < storyboard.scenes.length - 1) {
      await sleep(450);
    }
  }

  // Calibrate per-scene trailing silence so total runtime hits targetTotalDurationSec (~150s / 2:30)
  const calibrated = calibrateSceneDurations(
    speechDurations,
    storyboard.scenes,
    storyboard.targetTotalDurationSec,
  );
  const durations = {};

  for (const scene of storyboard.scenes) {
    const speechWavPath = path.join(AUDIO_DIR, `${scene.id}.speech.wav`);
    const wavPath = path.join(AUDIO_DIR, `${scene.id}.wav`);
    const cal = calibrated[scene.id];
    await padSpeechWav(speechWavPath, wavPath, cal.tailPadSec);
    const finalSec = await getMediaDurationSec(wavPath);
    durations[scene.id] = {
      wavPath,
      speechDurationSec: speechDurations[scene.id],
      tailPadSec: cal.tailPadSec,
      durationSec: finalSec,
    };
  }

  fs.writeFileSync(durationsPath, JSON.stringify(durations, null, 2));
  const totalSec = Object.values(durations).reduce(
    (sum, item) => sum + Number(item.durationSec || 0),
    0,
  );
  console.log(`Calibrated narration total across ${storyboard.scenes.length} scenes: ${totalSec.toFixed(2)}s (target=${storyboard.targetTotalDurationSec}s).`);
  return durations;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const force = process.argv.includes("--force");
  const skipTts = process.argv.includes("--skip-tts");
  const voiceIdx = process.argv.indexOf("--voice");
  const voiceOverride = voiceIdx >= 0 ? process.argv[voiceIdx + 1] : undefined;
  await generateAllNarration({ force, skipTts, voiceOverride });
}
