// Shared UI/engine constants for the `make` pipeline (script.md → narrated 9:16 mp4).

/** Project status union (string column in SQLite, validated by zod at the boundary). */
export type ProjectStatus = "draft" | "processing" | "done" | "error";

/** Generation mode union — `full` runs the whole script, `short` condenses via --short. */
export type Mode = "full" | "short";

export const MODES = ["full", "short"] as const satisfies readonly Mode[];

/**
 * Ordered engine pipeline stages, for the processing UI.
 * Keys are the `Job.stage` values the engine adapter emits.
 */
export const PIPELINE_STAGES = [
  { key: "normalize", label: "台本を整形" },
  { key: "condense", label: "ショート向けに凝縮" },
  { key: "segment", label: "セクション分割" },
  { key: "plan", label: "スライド設計" },
  { key: "render", label: "ナレーション・描画" },
  { key: "mux", label: "音声を合成" },
  { key: "done", label: "完了" },
] as const;
export type StageKey = (typeof PIPELINE_STAGES)[number]["key"];

/** Output size presets (width × height) — drive --width / --height. */
export const SIZE_PRESETS = [
  { label: "9:16 縦型ショート", w: 1080, h: 1920 },
  { label: "4:5 ポートレート", w: 1080, h: 1350 },
  { label: "16:9 横型", w: 1920, h: 1080 },
] as const;

/** --max-sec bounds (used when mode=short). */
export const MAX_SEC = { min: 15, max: 180, default: 60 } as const;
