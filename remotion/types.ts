/**
 * RenderProps — the contract between node-side orchestration (videoRenderService)
 * and the Remotion composition. These props are passed as inputProps to the
 * "ExplainerVideo" composition and fully drive a deterministic render.
 *
 * NOTE: kept dependency-free (no React import) so it can be imported from both
 * the Remotion composition and the node service.
 */

/** A single slide to be rendered by a template component. */
export type SlideRenderItem = {
  /** Template id — accepts kebab-case (title-slide) or PascalCase (TitleSlide). */
  template: string;
  /** Free-form vars consumed by the template (heading/bullets/body/quote/code/...). */
  vars: Record<string, unknown>;
  /** Absolute start time (seconds) on the global timeline. */
  startSec: number;
  /** Duration (seconds) this slide is visible. */
  durationSec: number;
};

/** Top-level inputProps for the ExplainerVideo composition. */
export type RenderProps = {
  title: string;
  /** Frames per second. Default 30. */
  fps: number;
  /** Output width in px. Default 1080 (9:16). */
  width: number;
  /** Output height in px. Default 1920 (9:16). */
  height: number;
  /** Total timeline duration in seconds (drives durationInFrames). */
  totalDurationSec: number;
  /** Ordered slides placed via <Sequence>. */
  slides: SlideRenderItem[];
};

/** Default props used by the composition (also used as a render fallback). */
export const DEFAULT_RENDER_PROPS: RenderProps = {
  title: "Explainer",
  fps: 30,
  width: 1080,
  height: 1920,
  totalDurationSec: 3,
  slides: [
    {
      template: "title-slide",
      vars: { title: "Explainer", subtitle: "Video Automation Studio" },
      startSec: 0,
      durationSec: 3,
    },
  ],
};
