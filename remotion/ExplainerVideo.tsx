import React from "react";
import { AbsoluteFill, Sequence, useVideoConfig } from "remotion";
import type { RenderProps, SlideRenderItem } from "./types.js";
import { COLORS } from "./theme.js";
import { TemplateProps } from "./templates/common.js";
import { TitleSlide } from "./templates/TitleSlide.js";
import { SectionHeader } from "./templates/SectionHeader.js";
import { BulletHero } from "./templates/BulletHero.js";
import { QuoteVisual } from "./templates/QuoteVisual.js";
import { TwoColumn } from "./templates/TwoColumn.js";
import { CodeSnippet } from "./templates/CodeSnippet.js";
import { DefaultSlide } from "./templates/DefaultSlide.js";

/** Normalize a template id to a canonical lookup key. */
function normalizeTemplate(template: string): string {
  return template.toLowerCase().replace(/[\s_+]+/g, "-");
}

/** Map canonical template id -> component. */
function pickTemplate(
  template: string
): React.FC<TemplateProps & { template?: string }> {
  switch (normalizeTemplate(template)) {
    case "title-slide":
    case "titleslide":
      return TitleSlide;
    case "section-header":
    case "sectionheader":
      return SectionHeader;
    case "bullet-hero":
    case "bullethero":
      return BulletHero;
    case "quote-visual":
    case "quotevisual":
    case "quote":
      return QuoteVisual;
    case "two-column":
    case "twocolumn":
      return TwoColumn;
    case "code-snippet":
    case "codesnippet":
      return CodeSnippet;
    default:
      return DefaultSlide;
  }
}

const SlideRenderer: React.FC<{ slide: SlideRenderItem }> = ({ slide }) => {
  const Component = pickTemplate(slide.template);
  return <Component vars={slide.vars} template={slide.template} />;
};

/**
 * Main composition. Places each slide on the timeline via <Sequence> using its
 * startSec/durationSec converted to frames. Deterministic — no LLM, no I/O.
 */
export const ExplainerVideo: React.FC<RenderProps> = ({ slides }) => {
  const { fps, durationInFrames } = useVideoConfig();

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.background }}>
      {slides.map((slide, i) => {
        const from = Math.max(0, Math.round(slide.startSec * fps));
        const rawDur = Math.round(slide.durationSec * fps);
        // Clamp so a sequence never runs past the composition end.
        const dur = Math.max(1, Math.min(rawDur, durationInFrames - from));
        if (dur <= 0) return null;
        return (
          <Sequence key={i} from={from} durationInFrames={dur} name={slide.template}>
            <SlideRenderer slide={slide} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
