import { GoogleGenAI } from "@google/genai";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  buildGeminiTtsPrompt,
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

async function convertToNormalizedWav(rawBytes, mimeType, wavOutPath, tailPadSec) {
  const isPcm = /pcm|l16/i.test(mimeType);
  const tempRaw = path.join(
    AUDIO_DIR,
    `${path.basename(wavOutPath, ".wav")}.raw.${isPcm ? "pcm" : "bin"}`,
  );
  fs.writeFileSync(tempRaw, rawBytes);

  try {
    const inputArgs = isPcm
      ? ["-f", "s16le", "-ar", String(parsePcmMimeRate(mimeType)), "-ac", "1", "-i", tempRaw]
      : ["-i", tempRaw];

    const afFilter = [
      "loudnorm=I=-16:TP=-1.5:LRA=11",
      `apad=pad_dur=${tailPadSec.toFixed(2)}`,
    ].join(",");

    await execFileAsync("ffmpeg", [
      "-y",
      ...inputArgs,
      "-af",
      afFilter,
      "-ar",
      "48000",
      "-ac",
      "2",
      "-c:a",
      "pcm_s16le",
      wavOutPath,
    ]);
  } finally {
    if (fs.existsSync(tempRaw)) {
      fs.unlinkSync(tempRaw);
    }
  }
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
      if (!fs.existsSync(wavPath)) {
        throw new Error(`--skip-tts requested, but missing cached audio: ${wavPath}`);
      }
    }
    console.log("Using cached Gemini TTS narration tracks.");
    return existing;
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "your-gemini-api-key-here") {
    throw new Error(
      "GEMINI_API_KEY is missing or unset. Add GEMINI_API_KEY to .env or export it before running generate-video.",
    );
  }

  const ai = new GoogleGenAI({ apiKey, apiVersion: "v1beta" });
  const durations = {};

  for (let i = 0; i < storyboard.scenes.length; i += 1) {
    const scene = storyboard.scenes[i];
    const wavPath = path.join(AUDIO_DIR, `${scene.id}.wav`);
    const metaPath = path.join(AUDIO_DIR, `${scene.id}.meta.json`);
    const prompt = buildGeminiTtsPrompt(scene.voiceover);
    const cacheKey = hashCacheKey({
      model,
      voice,
      prompt,
      tailPadSec: scene.tailPadSec,
    });

    let cacheHit = false;
    if (!force && fs.existsSync(wavPath) && fs.existsSync(metaPath)) {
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
      const sec = await getMediaDurationSec(wavPath);
      durations[scene.id] = { wavPath, durationSec: sec, cached: true };
      console.log(`  [${i + 1}/${storyboard.scenes.length}] ${scene.id}: using cached TTS (${sec.toFixed(2)}s)`);
      continue;
    }

    console.log(`  [${i + 1}/${storyboard.scenes.length}] ${scene.id}: synthesizing Gemini TTS (${model}, voice=${voice})...`);
    const { base64Data, mimeType } = await synthesizeSceneSpeech(
      ai,
      model,
      voice,
      prompt,
    );
    const audioBytes = Buffer.from(base64Data, "base64");
    await convertToNormalizedWav(audioBytes, mimeType, wavPath, scene.tailPadSec);

    const sec = await getMediaDurationSec(wavPath);
    fs.writeFileSync(
      metaPath,
      JSON.stringify(
        {
          sceneId: scene.id,
          model,
          voice,
          mimeType,
          cacheKey,
          durationSec: sec,
          generatedAt: new Date().toISOString(),
        },
        null,
        2,
      ),
    );
    durations[scene.id] = { wavPath, durationSec: sec, cached: false };
    console.log(`      -> ready (${sec.toFixed(2)}s)`);

    if (i < storyboard.scenes.length - 1) {
      await sleep(450);
    }
  }

  fs.writeFileSync(durationsPath, JSON.stringify(durations, null, 2));
  return durations;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const force = process.argv.includes("--force");
  const skipTts = process.argv.includes("--skip-tts");
  const voiceIdx = process.argv.indexOf("--voice");
  const voiceOverride = voiceIdx >= 0 ? process.argv[voiceIdx + 1] : undefined;
  const result = await generateAllNarration({ force, skipTts, voiceOverride });
  const totalSec = Object.values(result).reduce(
    (sum, item) => sum + Number(item.durationSec || 0),
    0,
  );
  console.log(`Gemini TTS narration complete: ${Object.keys(result).length} scenes, total ${totalSec.toFixed(2)}s.`);
}
