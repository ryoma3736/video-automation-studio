import React from "react";
import { Canvas, TemplateProps, str, strList, useEnter } from "./common.js";
import { COLORS, FONT_HEADING, FONT_BODY } from "../theme.js";

const Column: React.FC<{ items: string[] }> = ({ items }) => (
  <div
    style={{
      flex: 1,
      backgroundColor: COLORS.surface,
      borderRadius: 20,
      padding: 44,
      display: "flex",
      flexDirection: "column",
      gap: 22,
    }}
  >
    {items.map((it, i) => (
      <p
        key={i}
        style={{
          margin: 0,
          fontFamily: FONT_BODY,
          fontWeight: 600,
          fontSize: 40,
          lineHeight: 1.35,
          color: COLORS.inkSoft,
        }}
      >
        {it}
      </p>
    ))}
  </div>
);

/** Two side-by-side content columns with an optional title. */
export const TwoColumn: React.FC<TemplateProps> = ({ vars }) => {
  const { opacity, translateY } = useEnter();
  const title = str(vars, "title", str(vars, "heading", ""));
  // Accept either arrays or single strings for each column.
  const left = strList(vars, "left_content").length
    ? strList(vars, "left_content")
    : [str(vars, "left")].filter(Boolean);
  const right = strList(vars, "right_content").length
    ? strList(vars, "right_content")
    : [str(vars, "right")].filter(Boolean);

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
        {title ? (
          <h2
            style={{
              fontFamily: FONT_HEADING,
              fontWeight: 800,
              fontSize: 70,
              lineHeight: 1.15,
              margin: 0,
              color: COLORS.ink,
            }}
          >
            {title}
          </h2>
        ) : null}
        <div style={{ display: "flex", gap: 28 }}>
          <Column items={left} />
          <Column items={right} />
        </div>
      </div>
    </Canvas>
  );
};
