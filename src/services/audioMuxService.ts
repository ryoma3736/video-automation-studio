/**
 * Audio Mux Service (ffmpeg, local)
 *
 * - concatNarration: join per-section narration WAVs (in order) into a single
 *   track. Slide durations are derived from each clip's real TTS duration, so
 *   back-to-back concat keeps narration perfectly aligned with the video.
 * - muxVideoAudio: replace a (silent) video's audio with the narration track.
 *
 * All work is local via the ffmpeg binary. No cloud, no metered API.
 */

import { spawn } from "node:child_process";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { logger } from "../utils/logger.js";

function ffmpegBin(): string {
  return process.env.FFMPEG_PATH || "/opt/homebrew/bin/ffmpeg";
}

/** Run ffmpeg; resolve on exit 0, otherwise reject with stderr tail. */
function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegBin(), args, { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    child.stderr.on("data", (d) => {
      err += d.toString();
      if (err.length > 8000) err = err.slice(-8000);
    });
    child.on("error", (e) => reject(new Error(`ffmpeg spawn failed: ${e.message}`)));
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}: ${err.slice(-1200)}`));
    });
  });
}

/**
 * Concatenate narration clips (in order) into a single WAV.
 * Clips are expected to share format (pcm_s16le mono from macOS `say`); the
 * concat filter resamples to a common 24kHz mono just in case.
 */
export async function concatNarration(
  clipPaths: string[],
  outWavPath: string
): Promise<string> {
  if (clipPaths.length === 0) {
    throw new Error("concatNarration: no clips provided");
  }
  await fs.mkdir(path.dirname(path.resolve(outWavPath)), { recursive: true });

  const inputs: string[] = [];
  for (const p of clipPaths) inputs.push("-i", p);

  const n = clipPaths.length;
  const labels = clipPaths.map((_, i) => `[${i}:a]`).join("");
  const filter = `${labels}concat=n=${n}:v=0:a=1[a]`;

  await runFfmpeg([
    "-y",
    ...inputs,
    "-filter_complex",
    filter,
    "-map",
    "[a]",
    "-ac",
    "1",
    "-ar",
    "24000",
    outWavPath,
  ]);
  logger.info("Narration track built", { outWavPath, clips: n });
  return outWavPath;
}

/**
 * Mux a narration WAV into a (silent) video, replacing its audio track.
 * Copies the video stream (no re-encode), encodes audio to AAC.
 */
export async function muxVideoAudio(
  videoPath: string,
  audioPath: string,
  outPath: string
): Promise<string> {
  await fs.mkdir(path.dirname(path.resolve(outPath)), { recursive: true });
  await runFfmpeg([
    "-y",
    "-i",
    videoPath,
    "-i",
    audioPath,
    "-c:v",
    "copy",
    "-c:a",
    "aac",
    "-b:a",
    "192k",
    "-map",
    "0:v:0",
    "-map",
    "1:a:0",
    "-shortest",
    outPath,
  ]);
  logger.info("Muxed narration into video", { outPath });
  return outPath;
}
