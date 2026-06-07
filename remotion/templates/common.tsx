import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate } from "remotion";
import { COLORS, SPACE } from "../theme.js";

export type TemplateProps = {
  vars: Record<string, unknown>;
};

/** Read a string var with a fallback. */
export function str(
  vars: Record<string, unknown>,
  key: string,
  fallback = ""
): string {
  const v = vars[key];
  return typeof v === "string" ? v : v == null ? fallback : String(v);
}

/** Read a string-array var (tolerant of a single string). */
export function strList(vars: Record<string, unknown>, key: string): string[] {
  const v = vars[key];
  if (Array.isArray(v)) return v.map((x) => String(x));
  if (typeof v === "string" && v.length > 0) return [v];
  return [];
}

/**
 * Fade-in/up entrance progress for the first ~12 frames of a slide.
 * Returns { opacity, translateY } — compositor-only props (no layout animation).
 */
export function useEnter(): { opacity: number; translateY: number } {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const translateY = interpolate(frame, [0, 12], [24, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return { opacity, translateY };
}

/** Standard padded canvas with the theme background. */
export const Canvas: React.FC<{
  children: React.ReactNode;
  justify?: React.CSSProperties["justifyContent"];
}> = ({ children, justify = "center" }) => (
  <AbsoluteFill
    style={{
      backgroundColor: COLORS.background,
      color: COLORS.ink,
      padding: SPACE.pad,
      display: "flex",
      flexDirection: "column",
      justifyContent: justify,
    }}
  >
    {children}
  </AbsoluteFill>
);
