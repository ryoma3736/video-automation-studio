import React from "react";
import { Canvas, TemplateProps, str, useEnter } from "./common.js";
import { COLORS, FONT_HEADING, FONT_MONO } from "../theme.js";

/** Monospace code block on a dark surface with an optional caption + language. */
export const CodeSnippet: React.FC<TemplateProps> = ({ vars }) => {
  const { opacity, translateY } = useEnter();
  const code = str(vars, "code", "");
  const language = str(vars, "language");
  const caption = str(vars, "caption", str(vars, "title", ""));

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
        {caption ? (
          <h3
            style={{
              fontFamily: FONT_HEADING,
              fontWeight: 700,
              fontSize: 56,
              margin: 0,
              color: COLORS.ink,
            }}
          >
            {caption}
          </h3>
        ) : null}
        <pre
          style={{
            margin: 0,
            backgroundColor: COLORS.codeBg,
            color: COLORS.codeInk,
            borderRadius: 18,
            padding: 40,
            fontFamily: FONT_MONO,
            fontSize: 34,
            lineHeight: 1.5,
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
          }}
        >
          {language ? (
            <span style={{ display: "block", color: COLORS.accent, fontSize: 26, marginBottom: 16 }}>
              {language}
            </span>
          ) : null}
          <code>{code}</code>
        </pre>
      </div>
    </Canvas>
  );
};
