import React from "react";
import { Canvas, TemplateProps, str, useEnter } from "./common.js";
import { COLORS, FONT_HEADING } from "../theme.js";

/** Section divider: large number + section title. */
export const SectionHeader: React.FC<TemplateProps> = ({ vars }) => {
  const { opacity, translateY } = useEnter();
  const title = str(
    vars,
    "section_title",
    str(vars, "title", str(vars, "heading", "Section"))
  );
  const number = str(vars, "section_number", str(vars, "number"));

  return (
    <Canvas justify="center">
      <div
        style={{
          opacity,
          transform: `translateY(${translateY}px)`,
          display: "flex",
          flexDirection: "column",
          gap: 24,
        }}
      >
        {number ? (
          <span
            style={{
              fontFamily: FONT_HEADING,
              fontWeight: 800,
              fontSize: 160,
              lineHeight: 1,
              color: COLORS.accentSoft,
            }}
          >
            {number}
          </span>
        ) : null}
        <h2
          style={{
            fontFamily: FONT_HEADING,
            fontWeight: 800,
            fontSize: 84,
            lineHeight: 1.15,
            margin: 0,
            color: COLORS.ink,
          }}
        >
          {title}
        </h2>
      </div>
    </Canvas>
  );
};
