/**
 * Video Render Service (Remotion, deterministic, local)
 *
 * Bundles the root-level `remotion/` project and renders the "ExplainerVideo"
 * composition to an mp4 programmatically. No LLM is involved in the render path:
 * the SlideSpec[] + Timing[] are turned into deterministic inputProps.
 *
 * Resource safety: renderMedia runs with concurrency = 1 (one Chromium tab) to
 * keep memory bounded on 16 GB machines. Do NOT raise without a resource review.
 */

import * as path from "path";
import { fileURLToPath } from "url";
import { bundle } from "@remotion/bundler";
import { selectComposition, renderMedia } from "@remotion/renderer";
import type { SlideSpec, Timing } from "../types/index.js";
import { logger } from "../utils/logger.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));

/** Absolute path to the Remotion entry (root-level `remotion/index.ts`). */
function remotionEntry(): string {
  // dist/services/ or src/services/ -> ../../remotion/index.ts (repo root)
  return path.resolve(HERE, "../../remotion/index.ts");
}

export type SlideRenderItem = {
  template: string;
  vars: Record<string, unknown>;
  startSec: number;
  durationSec: number;
};

export type RenderProps = {
  title: string;
  fps: number;
  width: number;
  height: number;
  totalDurationSec: number;
  slides: SlideRenderItem[];
};

export type RenderStyle = {
  fps?: number;
  width?: number;
  height?: number;
  /** Per-slide seconds used when a section has no Timing. */
  defaultSlideSec?: number;
};

/**
 * Build deterministic RenderProps from slide specs + timings.
 * Each section's Timing duration is split evenly across that section's slides;
 * sections without a Timing fall back to `defaultSlideSec` per slide.
 */
export function buildRenderProps(
  meta: { title?: string },
  slides: SlideSpec[],
  timings: Timing[],
  style: RenderStyle = {}
): RenderProps {
  const fps = style.fps ?? 30;
  const width = style.width ?? 1080;
  const height = style.height ?? 1920;
  const defaultSlideSec = style.defaultSlideSec ?? 3;

  const timingBySection = new Map<string, Timing>();
  for (const t of timings) timingBySection.set(t.lineId, t);

  const items: SlideRenderItem[] = [];
  let cursor = 0;
  for (const spec of slides) {
    const count = Math.max(1, spec.slides.length);
    const t = timingBySection.get(spec.section_id);
    const sectionDur = t
      ? Math.max(0.1, t.endSec - t.startSec)
      : defaultSlideSec * count;
    const per = sectionDur / count;
    for (const su of spec.slides) {
      items.push({
        template: su.template,
        vars: (su.vars ?? {}) as Record<string, unknown>,
        startSec: cursor,
        durationSec: per,
      });
      cursor += per;
    }
  }

  return {
    title: meta.title ?? "Explainer",
    fps,
    width,
    height,
    totalDurationSec: Math.max(0.5, cursor),
    slides: items,
  };
}

/**
 * Render RenderProps to an mp4 at `outPath`. Returns the output path.
 */
export async function renderExplainerVideo(
  props: RenderProps,
  outPath: string
): Promise<string> {
  const inputProps = props as unknown as Record<string, unknown>;

  logger.info("Bundling Remotion project (first run may download Chromium)...");
  const serveUrl = await bundle({
    entryPoint: remotionEntry(),
    // Allow NodeNext-style `./foo.js` specifiers to resolve to .tsx/.ts sources.
    webpackOverride: (config) => ({
      ...config,
      resolve: {
        ...(config.resolve ?? {}),
        extensionAlias: {
          ".js": [".ts", ".tsx", ".js"],
          ...((config.resolve?.extensionAlias as Record<string, string[]>) ?? {}),
        },
      },
    }),
  });

  logger.info("Selecting composition...");
  const composition = await selectComposition({
    serveUrl,
    id: "ExplainerVideo",
    inputProps,
  });

  logger.info("Rendering media (concurrency=1)", {
    width: composition.width,
    height: composition.height,
    fps: composition.fps,
    durationInFrames: composition.durationInFrames,
    out: outPath,
  });

  let lastBucket = -1;
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    outputLocation: outPath,
    inputProps,
    // RESOURCE GUARD: single Chromium tab. Do not raise without review.
    concurrency: 1,
    chromiumOptions: { gl: "angle" },
    onProgress: ({ progress }) => {
      const bucket = Math.floor(progress * 5); // every 20%
      if (bucket !== lastBucket) {
        lastBucket = bucket;
        logger.info(`render ${Math.round(progress * 100)}%`);
      }
    },
  });

  logger.info("Render complete", { outPath });
  return outPath;
}
