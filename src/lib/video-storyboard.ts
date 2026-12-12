export type VideoSceneKind = "mobile" | "diagram" | "desktop";

export interface VideoScene {
  id: string;
  stepNumber: number;
  kind: VideoSceneKind;
  route: string;
  badge: string;
  captionHeadline: string;
  captionSubline: string;
  featurePills: string[];
  voiceover: string;
  tailPadSec: number;
}

export interface VideoStoryboard {
  title: string;
  subtitle: string;
  aspect: string;
  width: number;
  height: number;
  fps: number;
  targetTotalDurationSec: number;
  defaultVoice: string;
  ttsModel: string;
  canvasHex: string;
  scenes: VideoScene[];
}

export interface SceneTiming {
  targetDurationSec: number;
  speedFactor: number;
  padTailSec: number;
}

export interface CalibratedSceneAudio {
  targetDurationSec: number;
  tailPadSec: number;
}

const FORBIDDEN_PRODUCT_BRAND_PATTERN = /\bgemini\b/i;

export function validateVideoStoryboard(raw: unknown): VideoStoryboard {
  if (!raw || typeof raw !== "object") {
    throw new Error("Storyboard must be a JSON object.");
  }

  const obj = raw as Record<string, unknown>;
  const requiredStrings = [
    "title",
    "subtitle",
    "aspect",
    "defaultVoice",
    "ttsModel",
    "canvasHex",
  ] as const;
  for (const field of requiredStrings) {
    if (typeof obj[field] !== "string" || !obj[field].trim()) {
      throw new Error(`Storyboard field "${field}" must be a non-empty string.`);
    }
  }

  if (
    FORBIDDEN_PRODUCT_BRAND_PATTERN.test(String(obj.title)) ||
    FORBIDDEN_PRODUCT_BRAND_PATTERN.test(String(obj.subtitle))
  ) {
    throw new Error(
      'Storyboard title/subtitle must use "Alfred" branding rather than naming Gemini.',
    );
  }

  if (
    typeof obj.width !== "number" ||
    obj.width <= 0 ||
    typeof obj.height !== "number" ||
    obj.height <= 0 ||
    typeof obj.fps !== "number" ||
    obj.fps <= 0
  ) {
    throw new Error("Storyboard width, height, and fps must be positive numbers.");
  }

  const targetTotalDurationSec =
    typeof obj.targetTotalDurationSec === "number" &&
    obj.targetTotalDurationSec > 0
      ? obj.targetTotalDurationSec
      : 150;

  if (!Array.isArray(obj.scenes) || obj.scenes.length === 0) {
    throw new Error("Storyboard must define at least one scene.");
  }

  const seenIds = new Set<string>();
  const scenes: VideoScene[] = obj.scenes.map((entry, idx) => {
    if (!entry || typeof entry !== "object") {
      throw new Error(`Scene at index ${idx} must be an object.`);
    }
    const s = entry as Record<string, unknown>;
    const id = typeof s.id === "string" ? s.id.trim() : "";
    if (!id) {
      throw new Error(`Scene at index ${idx} is missing a valid id.`);
    }
    if (seenIds.has(id)) {
      throw new Error(`Duplicate scene id "${id}".`);
    }
    seenIds.add(id);

    const rawKind = typeof s.kind === "string" ? s.kind.trim() : "mobile";
    if (rawKind !== "mobile" && rawKind !== "diagram" && rawKind !== "desktop") {
      throw new Error(
        `Scene "${id}" kind "${rawKind}" must be mobile, diagram, or desktop.`,
      );
    }

    const route = typeof s.route === "string" ? s.route.trim() : "";
    if (!route.startsWith("/")) {
      throw new Error(`Scene "${id}" route must start with "/".`);
    }
    if (route === "/pitch" || route.startsWith("/pitch/")) {
      throw new Error(
        `Scene "${id}" route "${route}" is forbidden: /pitch must not appear in the new-user pitch video.`,
      );
    }

    const badge = typeof s.badge === "string" ? s.badge.trim() : "";
    const captionHeadline =
      typeof s.captionHeadline === "string" ? s.captionHeadline.trim() : "";
    const captionSubline =
      typeof s.captionSubline === "string" ? s.captionSubline.trim() : "";
    const voiceover = typeof s.voiceover === "string" ? s.voiceover.trim() : "";

    if (!badge || !captionHeadline || !captionSubline || !voiceover) {
      throw new Error(
        `Scene "${id}" must have non-empty badge, captionHeadline, captionSubline, and voiceover.`,
      );
    }

    const featurePills = Array.isArray(s.featurePills)
      ? s.featurePills
          .filter((p): p is string => typeof p === "string" && p.trim().length > 0)
          .map((p) => p.trim())
      : [];
    if (featurePills.length === 0) {
      throw new Error(`Scene "${id}" must include at least one feature pill.`);
    }

    const userVisibleTexts = [
      badge,
      captionHeadline,
      captionSubline,
      voiceover,
      ...featurePills,
    ];
    for (const txt of userVisibleTexts) {
      if (/\/pitch\b/i.test(txt)) {
        throw new Error(`Scene "${id}" must not reference /pitch.`);
      }
      if (FORBIDDEN_PRODUCT_BRAND_PATTERN.test(txt)) {
        throw new Error(
          `Scene "${id}" must credit Alfred rather than naming Gemini in viewer-facing copy.`,
        );
      }
    }

    const stepNumber =
      typeof s.stepNumber === "number" && Number.isInteger(s.stepNumber)
        ? s.stepNumber
        : idx + 1;

    const tailPadSec =
      typeof s.tailPadSec === "number" && s.tailPadSec >= 0 ? s.tailPadSec : 0.6;

    return {
      id,
      stepNumber,
      kind: rawKind,
      route,
      badge,
      captionHeadline,
      captionSubline,
      featurePills,
      voiceover,
      tailPadSec,
    };
  });

  return {
    title: String(obj.title).trim(),
    subtitle: String(obj.subtitle).trim(),
    aspect: String(obj.aspect).trim(),
    width: obj.width,
    height: obj.height,
    fps: obj.fps,
    targetTotalDurationSec,
    defaultVoice: String(obj.defaultVoice).trim(),
    ttsModel: String(obj.ttsModel).trim(),
    canvasHex: String(obj.canvasHex).trim(),
    scenes,
  };
}

export function buildGeminiTtsPrompt(voiceover: string): string {
  const cleaned = voiceover.trim();
  if (!cleaned) {
    throw new Error("Voiceover text cannot be empty.");
  }
  return `Read aloud as a warm, confident, unhurried startup product narrator in clear conversational English. Pronounce every word distinctly at a relaxed presentation pace without adding extra words:\n\n${cleaned}`;
}

export function parsePcmMimeRate(mimeType: string | undefined): number {
  if (!mimeType) {
    return 24000;
  }
  const match = mimeType.match(/rate=(\d+)/i);
  if (!match) {
    return 24000;
  }
  const parsed = Number.parseInt(match[1], 10);
  return Number.isFinite(parsed) && parsed >= 8000 ? parsed : 24000;
}

export function calibrateSceneDurations(
  measuredSpeechSecs: Record<string, number>,
  scenes: VideoScene[],
  targetTotalSec = 150,
): Record<string, CalibratedSceneAudio> {
  if (scenes.length === 0) {
    return {};
  }

  const baseSpeech = scenes.map((scene) => {
    const raw = measuredSpeechSecs[scene.id] ?? 10;
    return Math.max(1, Number(raw.toFixed(3)));
  });

  const defaultPads = scenes.map((s) => Math.max(0.45, s.tailPadSec || 0.6));
  const sumSpeech = baseSpeech.reduce((a, b) => a + b, 0);
  const minTotal = sumSpeech + defaultPads.reduce((a, b) => a + b, 0);

  let pads: number[];
  if (targetTotalSec <= minTotal) {
    pads = defaultPads;
  } else {
    const extraAvailable = targetTotalSec - minTotal;
    const perSceneExtra = extraAvailable / scenes.length;
    pads = defaultPads.map((p) =>
      Number(Math.min(4.5, p + perSceneExtra).toFixed(3)),
    );
  }

  const result: Record<string, CalibratedSceneAudio> = {};
  for (let i = 0; i < scenes.length; i += 1) {
    const speech = baseSpeech[i];
    const pad = pads[i];
    result[scenes[i].id] = {
      tailPadSec: pad,
      targetDurationSec: Number((speech + pad).toFixed(3)),
    };
  }
  return result;
}

export function computeSceneTiming(
  audioSec: number,
  rawVideoSec: number,
  maxSpeedup = 1.25,
): SceneTiming {
  const safeAudio = Math.max(1, Number(audioSec.toFixed(3)));
  const safeVideo = Math.max(0.5, Number(rawVideoSec.toFixed(3)));

  if (safeVideo <= safeAudio) {
    return {
      targetDurationSec: safeAudio,
      speedFactor: 1,
      padTailSec: Number((safeAudio - safeVideo).toFixed(3)),
    };
  }

  const ratio = safeVideo / safeAudio;
  const speedFactor = Number(Math.min(maxSpeedup, ratio).toFixed(4));
  return {
    targetDurationSec: safeAudio,
    speedFactor,
    padTailSec: 0,
  };
}
