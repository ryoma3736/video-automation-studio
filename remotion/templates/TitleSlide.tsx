import React from "react";
import { Canvas, TemplateProps, str, useEnter } from "./common.js";
import { COLORS, FONT_HEADING, FONT_BODY } from "../theme.js";

/** Opening title slide: large title + optional subtitle. */
export const TitleSlide: React.FC<TemplateProps> = ({ vars }) => {
  const { opacity, translateY } = useEnter();
  const title = str(vars, "title", str(vars, "heading", "Untitled"));
  const subtitle = str(vars, "subtitle");

  return (
    <Canvas justify="center">
      <div
        style={{
          opacity,
          transform: `translateY(${translateY}px)`,
          display: "flex",
          flexDirection: "column",
          gap: 28,
        }}
      >
        <div
          style={{
            width: 84,
            height: 8,
            borderRadius: 4,
            backgroundColor: COLORS.accent,
          }}
        />
        <h1
          style={{
            fontFamily: FONT_HEADING,
            fontWeight: 800,
            fontSize: 96,
            lineHeight: 1.1,
            margin: 0,
            color: COLORS.ink,
          }}
        >
          {title}
        </h1>
        {subtitle ? (
          <p
            style={{
              fontFamily: FONT_BODY,
              fontWeight: 500,
              fontSize: 44,
              lineHeight: 1.4,
              margin: 0,
              color: COLORS.inkSoft,
            }}
          >
            {subtitle}
          </p>
        ) : null}
      </div>
    </Canvas>
  );
};
