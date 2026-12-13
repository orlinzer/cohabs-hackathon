#!/bin/sh
# DESC: Generate 16:9 narrated MP4 pitch video via Playwright + Gemini TTS + ffmpeg
set -eu

ROOT_DIR="$(cd "$(dirname "$0")/.." >/dev/null 2>&1 && pwd)"

for bin in node ffmpeg ffprobe; do
  if ! command -v "$bin" >/dev/null 2>&1; then
    echo "Error: Required tool '$bin' is not installed or not on PATH." >&2
    exit 1
  fi
done

exec node "$ROOT_DIR/app-scripts/generate-demo-video.mjs" "$@"
