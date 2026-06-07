import React from "react";
import { Composition } from "remotion";
import { ExplainerVideo } from "./ExplainerVideo.js";
import { DEFAULT_RENDER_PROPS } from "./types.js";
import type { RenderProps } from "./types.js";

/**
 * Remotion root: registers the single "ExplainerVideo" composition.
 *
 * fps/width/height/durationInFrames are derived from the inputProps at render
 * time via calculateMetadata, so the same composition renders 9:16, 16:9, any
 * fps, and any duration purely from props (no per-video project generation).
 */
export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="ExplainerVideo"
      component={ExplainerVideo}
      durationInFrames={Math.max(
        1,
        Math.ceil(DEFAULT_RENDER_PROPS.totalDurationSec * DEFAULT_RENDER_PROPS.fps)
      )}
      fps={DEFAULT_RENDER_PROPS.fps}
      width={DEFAULT_RENDER_PROPS.width}
      height={DEFAULT_RENDER_PROPS.height}
      defaultProps={DEFAULT_RENDER_PROPS}
      calculateMetadata={({ props }: { props: RenderProps }) => ({
        durationInFrames: Math.max(1, Math.ceil(props.totalDurationSec * props.fps)),
        fps: props.fps,
        width: props.width,
        height: props.height,
      })}
    />
  );
};
