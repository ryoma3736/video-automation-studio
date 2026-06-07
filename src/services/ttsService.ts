/**
 * TTS Service (local, free — macOS `say`)
 *
 * Generates narration WAV audio for each section locally via the macOS `say`
 * command (no API key, no network). Real durations are measured with ffprobe so
 * the downstream render path can sync slides to actual narration length.
 *
 * This service is deliberately separate from `audioService.ts` (cloud
 * providers: ElevenLabs/OpenAI/Voicepeak). There is NO silent fallback to a
 * dummy/silent clip: a `say` or ffprobe failure throws with stderr attached.
 *
 * Sections are synthesized strictly sequentially (no parallelism) to avoid I/O
 * contention and keep resource usage bounded.
 */

import { spawn } from "node:child_process";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { logger } from "../utils/logger.js";

/** One synthesized narration clip with its real (ffprobe-measured) duration. */
export type AudioClip = {
  id: string;
  text: string;
  audioPath: string;
  durationSec: number;
};

/** TTS provider abstraction (kept for future expansion). Default: "say". */
export type TtsProvider = "say";

export type TtsOptions = {
  /** Voice name (e.g. "Kyoko"). Falls back to env TTS_VOICE, then "Kyoko". */
  voice?: string;
  /** Speaking rate in words-per-minute (passed to `say -r`). */
  rate?: number;
  /** Provider selector (default "say"). */
  provider?: TtsProvider;
};

const DEFAULT_VOICE = "Kyoko"; // ja_JP
const SAMPLE_RATE = 24000;

/** Resolve a binary, allowing Homebrew's /opt/homebrew/bin for ffprobe. */
function ffprobeBin(): string {
  return process.env.FFPROBE_PATH ?? "/opt/homebrew/bin/ffprobe";
}

/**
 * Run a command, collecting stdout/stderr. Resolves with stdout on exit 0;
 * rejects with an Error including stderr on non-zero exit or spawn failure.
 */
function run(cmd: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.on("error", (err) =>
      reject(new Error(`${cmd} spawn failed: ${err.message}`))
    );
    child.on("close", (code) => {
      if (code === 0) resolve(stdout);
      else
        reject(
          new Error(`${cmd} exited with code ${code}: ${stderr.trim() || "(no stderr)"}`)
        );
    });
  });
}

/**
 * Return true if `voice` is an installed `say` voice. The voice name is the
 * first whitespace-delimited token on each line of `say -v '?'` output.
 */
async function voiceExists(voice: string): Promise<boolean> {
  const out = await run("say", ["-v", "?"]);
  const names = out
    .split("\n")
    .map((line) => line.trim().split(/\s+/)[0])
    .filter(Boolean);
  return names.some((n) => n.toLowerCase() === voice.toLowerCase());
}

/**
 * Synthesize `text` to a WAV file at `outPath` using macOS `say`.
 *
 * The text is written to a temp file and passed via `-f` to avoid argument
 * length limits and shell escaping issues. If the requested voice is not
 * installed, the voice flag is dropped (system default) with a warn log — this
 * is robustness of voice selection, not a silent content fallback.
 */
export async function synthesizeText(
  text: string,
  outPath: string,
  opts: TtsOptions = {}
): Promise<void> {
  const requestedVoice = opts.voice ?? process.env.TTS_VOICE ?? DEFAULT_VOICE;

  let useVoice: string | undefined = requestedVoice;
  if (!(await voiceExists(requestedVoice))) {
    logger.warn("Requested say voice not installed; using system default", {
      requestedVoice,
    });
    useVoice = undefined;
  }

  const tmpFile = path.join(
    os.tmpdir(),
    `vas_tts_${Date.now()}_${Math.random().toString(36).slice(2)}.txt`
  );
  await fs.writeFile(tmpFile, text, "utf8");

  try {
    const args: string[] = [];
    if (useVoice) args.push("-v", useVoice);
    if (typeof opts.rate === "number") args.push("-r", String(opts.rate));
    args.push(
      "--file-format=WAVE",
      `--data-format=LEI16@${SAMPLE_RATE}`,
      "-o",
      outPath,
      "-f",
      tmpFile
    );

    logger.debug("Synthesizing narration via say", { outPath, voice: useVoice });
    await run("say", args);
  } finally {
    await fs.rm(tmpFile, { force: true });
  }
}

/**
 * Probe the real duration (seconds) of an audio file via ffprobe.
 */
export async function probeDurationSec(audioPath: string): Promise<number> {
  const out = await run(ffprobeBin(), [
    "-v",
    "error",
    "-show_entries",
    "format=duration",
    "-of",
    "default=noprint_wrappers=1:nokey=1",
    audioPath,
  ]);
  const durationSec = Number.parseFloat(out.trim());
  if (!Number.isFinite(durationSec) || durationSec <= 0) {
    throw new Error(
      `ffprobe returned invalid duration for ${audioPath}: "${out.trim()}"`
    );
  }
  return durationSec;
}

/**
 * Synthesize a single section's narration into `<outDir>/<id>.wav` and measure
 * its real duration. Returns the resulting AudioClip.
 */
export async function synthesizeSection(
  section: { id: string; text: string },
  outDir: string,
  opts: TtsOptions = {}
): Promise<AudioClip> {
  await fs.mkdir(outDir, { recursive: true });
  const audioPath = path.join(outDir, `${section.id}.wav`);
  await synthesizeText(section.text, audioPath, opts);
  const durationSec = await probeDurationSec(audioPath);
  logger.info("Section narration synthesized", {
    id: section.id,
    audioPath,
    durationSec,
  });
  return { id: section.id, text: section.text, audioPath, durationSec };
}

/**
 * Synthesize narration for multiple sections sequentially (no parallelism, to
 * avoid I/O contention and protect resources). Returns AudioClip[] in order.
 */
export async function synthesizeSections(
  sections: { id: string; text: string }[],
  outDir: string,
  opts: TtsOptions = {}
): Promise<AudioClip[]> {
  const clips: AudioClip[] = [];
  for (const section of sections) {
    clips.push(await synthesizeSection(section, outDir, opts));
  }
  return clips;
}
