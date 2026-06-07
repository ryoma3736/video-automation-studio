import React from "react";
import { Img } from "remotion";
import { Canvas, TemplateProps, str, useEnter } from "./common.js";
import { COLORS, FONT_HEADING, FONT_BODY } from "../theme.js";

/**
 * Impactful quote. If an `image`/`image_ref` URL is provided it is shown above
 * the quote; otherwise the quote stands alone (text-only fallback).
 */
export const QuoteVisual: React.FC<TemplateProps> = ({ vars }) => {
  const { opacity, translateY } = useEnter();
  const quote = str(vars, "quote", str(vars, "body", ""));
  const source = str(vars, "source");
  const image = str(vars, "image", str(vars, "image_ref"));
  const isUrl = /^(https?:|data:|\/)/.test(image);

  return (
    <Canvas justify="center">
      <div
        style={{
          opacity,
          transform: `translateY(${translateY}px)`,
          display: "flex",
          flexDirection: "column",
          gap: 40,
        }}
      >
        {image && isUrl ? (
          <Img
            src={image}
            style={{
              width: "100%",
              height: 540,
              objectFit: "cover",
              borderRadius: 20,
              backgroundColor: COLORS.surface,
            }}
          />
        ) : null}
        <blockquote
          style={{
            margin: 0,
            fontFamily: FONT_HEADING,
            fontWeight: 700,
            fontSize: 68,
            lineHeight: 1.3,
            color: COLORS.ink,
          }}
        >
          <span style={{ color: COLORS.accent }}>“</span>
          {quote}
          <span style={{ color: COLORS.accent }}>”</span>
        </blockquote>
        {source ? (
          <p
            style={{
              margin: 0,
              fontFamily: FONT_BODY,
              fontWeight: 600,
              fontSize: 40,
              color: COLORS.inkSoft,
            }}
          >
            — {source}
          </p>
        ) : null}
      </div>
    </Canvas>
  );
};
