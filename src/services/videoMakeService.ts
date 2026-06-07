/**
 * Video Make Service — end-to-end local assembly:
 *   sections (narration + slides)  ->  TTS (macOS say, local)
 *     -> slide durations from real TTS durations
 *     -> Remotion render (silent video, concurrency=1)
 *     -> concat narration track (ffmpeg)
 *     -> mux narration into video (ffmpeg)
 *
 * No metered API: TTS = `say`, render = local Remotion, audio = ffmpeg.
 * The upstream LLM steps (normalize/segment/slidespec) run via the
 * claude-local provider (Anthropic subscription) and feed `sections` here.
 */

import * as os from "node:os";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import type { SlideUnit, SlideSpec, Timing } from "../types/index.js";
import { logger } from "../utils/logger.js";
import { synthesizeSections } from "./ttsService.js";
import {
  buildRenderProps,
  renderExplainerVideo,
  type RenderStyle,
} from "./videoRenderService.js";
import { concatNarration, muxVideoAudio } from "./audioMuxService.js";

/** One narrated section: spoken text + the slide(s) shown while it plays. */
export type MakeSection = {
  id: string;
  narration: string;
  slides: SlideUnit[];
};

export type MakeOptions = {
  title?: string;
  style?: RenderStyle;
  voice?: string;
  /** Working dir for intermediate audio/video; a temp dir if omitted. */
  workDir?: string;
  /** Keep intermediate files (default false). */
  keepIntermediate?: boolean;
};

export type MakeResult = {
  outPath: string;
  durationSec: number;
  sections: number;
  slides: number;
};

/**
 * Assemble a narrated explainer video from sections. Slide durations are taken
 * from the real TTS duration of each section so audio and video stay in sync.
 */
export async function makeVideo(
  sections: MakeSection[],
  outPath: string,
  opts: MakeOptions = {}
): Promise<MakeResult> {
  if (sections.length === 0) throw new Error("makeVideo: no sections provided");
  for (const s of sections) {
    if (!s.narration || s.narration.trim().length === 0) {
      throw new Error(`makeVideo: section "${s.id}" has empty narration`);
    }
    if (!s.slides || s.slides.length === 0) {
      throw new Error(`makeVideo: section "${s.id}" has no slides`);
    }
  }

  const workDir =
    opts.workDir || (await fs.mkdtemp(path.join(os.tmpdir(), "vas-make-")));
  const audioDir = path.join(workDir, "audio");

  // 1. TTS each section (local `say`) -> real per-section durations.
  logger.info("TTS: synthesizing narration (local say)", { sections: sections.length });
  const clips = await synthesizeSections(
    sections.map((s) => ({ id: s.id, text: s.narration })),
    audioDir,
    { voice: opts.voice }
  );

  // 2. Timings from real TTS durations (cumulative, no gaps).
  const timings: Timing[] = [];
  let cursor = 0;
  for (const c of clips) {
    timings.push({
      lineId: c.id,
      startSec: cursor,
      endSec: cursor + c.durationSec,
      gapAfterSec: 0,
    });
    cursor += c.durationSec;
  }
  const totalDurationSec = cursor;

  // 3. SlideSpec[] (section -> its slides); buildRenderProps splits each
  //    section's duration across its slides.
  const slideSpecs: SlideSpec[] = sections.map((s) => ({
    section_id: s.id,
    slides: s.slides,
  }));
  const renderProps = buildRenderProps(
    { title: opts.title },
    slideSpecs,
    timings,
    opts.style ?? {}
  );

  // 4. Render silent video.
  const silentVideo = path.join(workDir, "silent.mp4");
  logger.info("Render: silent video", {
    totalDurationSec: totalDurationSec.toFixed(2),
    slides: renderProps.slides.length,
  });
  await renderExplainerVideo(renderProps, silentVideo);

  // 5. Concat narration in section order.
  const narrationWav = path.join(workDir, "narration.wav");
  await concatNarration(
    clips.map((c) => c.audioPath),
    narrationWav
  );

  // 6. Mux narration into the video.
  await muxVideoAudio(silentVideo, narrationWav, outPath);

  if (!opts.keepIntermediate && !opts.workDir) {
    await fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }

  logger.info("makeVideo complete", { outPath, durationSec: totalDurationSec.toFixed(2) });
  return {
    outPath,
    durationSec: totalDurationSec,
    sections: sections.length,
    slides: renderProps.slides.length,
  };
}
