/**
 * Shared visual theme for Explainer templates.
 *
 * Design constraints (per brand/anti-AI-slop rules):
 * - No purple gradients on white, no heavy drop shadows / glows.
 * - No Inter / Roboto / Arial by name — use generic system-ui / sans-serif stacks.
 * - 9:16 vertical, generous whitespace, WCAG AA contrast.
 */

// Generic font stacks (no banned named fonts).
export const FONT_HEADING =
  'system-ui, "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif';
export const FONT_BODY =
  'system-ui, "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif';
export const FONT_MONO =
  'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

export const COLORS = {
  // Near-black ink on a warm off-white — high contrast (>= 7:1, AAA).
  background: "#fbfbf8",
  ink: "#16181d",
  inkSoft: "#454a55",
  // Single calm accent (teal), not a gradient.
  accent: "#0f766e",
  accentSoft: "#d7ece9",
  rule: "#d9dae0",
  surface: "#f1f1ec",
  codeBg: "#1c1f26",
  codeInk: "#e7e9ee",
} as const;

export const SPACE = {
  pad: 96, // outer slide padding
  gap: 36,
} as const;
