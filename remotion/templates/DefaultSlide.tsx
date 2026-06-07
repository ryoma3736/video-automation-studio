import React from "react";
import { Canvas, TemplateProps, str, strList, useEnter } from "./common.js";
import { COLORS, FONT_HEADING, FONT_BODY } from "../theme.js";

/**
 * Fallback renderer for unknown/unmapped templates. Best-effort surfaces any
 * heading + body/bullets so no slide silently renders blank.
 */
export const DefaultSlide: React.FC<TemplateProps & { template?: string }> = ({
  vars,
  template,
}) => {
  const { opacity, translateY } = useEnter();
  const heading = str(
    vars,
    "title",
    str(vars, "heading", str(vars, "caption", template ?? ""))
  );
  const body = str(vars, "body", str(vars, "text", str(vars, "quote", "")));
  const bullets = strList(vars, "bullets");

  return (
    <Canvas justify="center">
      <div
        style={{
          opacity,
          transform: `translateY(${translateY}px)`,
          display: "flex",
          flexDirection: "column",
          gap: 32,
        }}
      >
        {heading ? (
          <h2
            style={{
              fontFamily: FONT_HEADING,
              fontWeight: 800,
              fontSize: 72,
              lineHeight: 1.15,
              margin: 0,
              color: COLORS.ink,
            }}
          >
            {heading}
          </h2>
        ) : null}
        {body ? (
          <p
            style={{
              margin: 0,
              fontFamily: FONT_BODY,
              fontWeight: 500,
              fontSize: 46,
              lineHeight: 1.4,
              color: COLORS.inkSoft,
            }}
          >
            {body}
          </p>
        ) : null}
        {bullets.length > 0 ? (
          <ul style={{ margin: 0, paddingLeft: 36, display: "flex", flexDirection: "column", gap: 18 }}>
            {bullets.map((b, i) => (
              <li
                key={i}
                style={{
                  fontFamily: FONT_BODY,
                  fontWeight: 500,
                  fontSize: 42,
                  lineHeight: 1.35,
                  color: COLORS.inkSoft,
                }}
              >
                {b}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </Canvas>
  );
};
