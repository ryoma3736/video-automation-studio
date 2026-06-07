import React from "react";
import { Canvas, TemplateProps, str, strList, useEnter } from "./common.js";
import { COLORS, FONT_HEADING, FONT_BODY } from "../theme.js";

/** Heading + up to 3 bullet points (large, readable). */
export const BulletHero: React.FC<TemplateProps> = ({ vars }) => {
  const { opacity, translateY } = useEnter();
  const heading = str(vars, "title", str(vars, "heading", ""));
  const bullets = strList(vars, "bullets").slice(0, 3);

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
        {heading ? (
          <h2
            style={{
              fontFamily: FONT_HEADING,
              fontWeight: 800,
              fontSize: 78,
              lineHeight: 1.15,
              margin: 0,
              color: COLORS.ink,
            }}
          >
            {heading}
          </h2>
        ) : null}
        <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 28 }}>
          {bullets.map((b, i) => (
            <li
              key={i}
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 24,
                fontFamily: FONT_BODY,
                fontWeight: 600,
                fontSize: 52,
                lineHeight: 1.35,
                color: COLORS.inkSoft,
              }}
            >
              <span
                style={{
                  marginTop: 18,
                  flex: "0 0 auto",
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  backgroundColor: COLORS.accent,
                }}
              />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      </div>
    </Canvas>
  );
};
