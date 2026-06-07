"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Zap, Film, SlidersHorizontal, ChevronDown, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Label, Hint } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { Select } from "@/components/ui/select";
import { cn } from "@/lib/cn";
import { MAX_SEC, SIZE_PRESETS } from "@/lib/constants";
import type { Mode } from "@/lib/constants";
import type { ProjectDTO } from "@/lib/serialize";

const FPS = 30;

export function ComposeForm() {
  const router = useRouter();

  const [script, setScript] = React.useState("");
  const [title, setTitle] = React.useState("");
  const [mode, setMode] = React.useState<Mode>("short");
  const [maxSec, setMaxSec] = React.useState<number>(MAX_SEC.default);
  const [sizeIdx, setSizeIdx] = React.useState(0);
  const [voice, setVoice] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const canSubmit = script.trim().length > 0 && !busy;

  const submit = async (): Promise<void> => {
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    const preset = SIZE_PRESETS[sizeIdx];
    const v = voice.trim();
    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || "無題のプロジェクト",
          scriptMarkdown: script,
          mode,
          maxSec,
          width: preset.w,
          height: preset.h,
          fps: FPS,
          // omit `voice` when blank — the API schema accepts string | undefined (not null).
          ...(v ? { voice: v } : {}),
        }),
      });
      const data = (await res.json()) as { project?: ProjectDTO; error?: string };
      if (!res.ok || !data.project) {
        throw new Error(data.error ?? "プロジェクトの作成に失敗しました");
      }
      const id = data.project.id;

      const gen = await fetch(`/api/projects/${id}/generate`, { method: "POST" });
      if (!gen.ok) {
        const e = (await gen.json().catch(() => ({}))) as { error?: string };
        throw new Error(e.error ?? "生成の開始に失敗しました");
      }
      router.push(`/projects/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "失敗しました");
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
      className="space-y-10"
    >
      {/* Title block — editorial hero */}
      <div>
        <h1 className="font-display text-[length:var(--text-display)] font-semibold leading-[1.04] tracking-tight text-ink">
          Compose your video.
        </h1>
        <p className="mt-5 max-w-md text-lg leading-relaxed text-dim">
          台本を置けば、ナレーション付きの動画になる。ローカルで、静かに。
        </p>
      </div>

      {/* The single focus: the script */}
      <div className="space-y-2.5">
        <Label htmlFor="script" className="sr-only">
          台本
        </Label>
        <Textarea
          id="script"
          value={script}
          onChange={(e) => setScript(e.target.value)}
          placeholder="ここに台本（Markdown）を貼り付け…"
          className="min-h-[280px] rounded-[var(--radius-lg)] bg-surface p-5 text-lg leading-relaxed shadow-[var(--shadow-soft)]"
          autoFocus
        />
      </div>

      {/* Title + mode, side by side on wider screens */}
      <div className="grid gap-7 sm:grid-cols-[1fr_auto] sm:items-end">
        <div className="space-y-2.5">
          <Label htmlFor="title">タイトル</Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="無題のプロジェクト"
          />
        </div>
        <div className="space-y-2.5">
          <Label>長さ</Label>
          <Segmented<Mode>
            value={mode}
            onChange={setMode}
            options={[
              { value: "short", label: "ショート", icon: Zap, hint: "要点を凝縮した短尺" },
              { value: "full", label: "フル", icon: Film, hint: "台本全体を動画化" },
            ]}
          />
        </div>
      </div>

      {/* Advanced settings — opacity/height collapse, no layout jank */}
      <div className="rounded-[var(--radius-lg)] border border-border bg-surface">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left transition-colors duration-[var(--dur-base)] [transition-timing-function:var(--ease-out)] hover:bg-surface-2 rounded-[var(--radius-lg)]"
        >
          <span className="flex items-center gap-2.5 text-sm font-medium text-ink">
            <SlidersHorizontal className="size-4 text-faint" aria-hidden /> 詳細設定
          </span>
          <ChevronDown
            aria-hidden
            className={cn(
              "size-4 text-faint transition-transform duration-[var(--dur-base)] [transition-timing-function:var(--ease-out)]",
              open && "rotate-180",
            )}
          />
        </button>

        <AnimatePresence initial={false}>
          {open && (
            <motion.div
              key="advanced"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="space-y-7 border-t border-border px-5 py-6">
              {mode === "short" && (
                <div className="space-y-2.5">
                  <Label htmlFor="maxSec">最大の長さ</Label>
                  <Select
                    id="maxSec"
                    value={maxSec}
                    onChange={(e) => setMaxSec(Number(e.target.value))}
                  >
                    {[15, 30, 45, 60, 90, 120, 180].map((s) => (
                      <option key={s} value={s}>
                        {s} 秒
                      </option>
                    ))}
                  </Select>
                  <Hint>ショート時のみ。{MAX_SEC.min}〜{MAX_SEC.max} 秒に収めます。</Hint>
                </div>
              )}

              <div className="space-y-2.5">
                <Label htmlFor="size">解像度</Label>
                <Select
                  id="size"
                  value={sizeIdx}
                  onChange={(e) => setSizeIdx(Number(e.target.value))}
                >
                  {SIZE_PRESETS.map((p, i) => (
                    <option key={p.label} value={i}>
                      {p.label}（{p.w}×{p.h}）
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-2.5">
                <Label htmlFor="voice">ナレーション音声（任意）</Label>
                <Input
                  id="voice"
                  value={voice}
                  onChange={(e) => setVoice(e.target.value)}
                  placeholder="Kyoko"
                />
                <Hint>macOS の音声名。空欄ならシステム既定の声を使います。</Hint>
              </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {error && (
        <p className="rounded-[var(--radius-md)] border border-danger/30 bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Hint className="max-w-xs">
          処理はローカルで実行されます。生成には少し時間がかかることがあります。
        </Hint>
        <Button type="submit" size="lg" disabled={!canSubmit}>
          {busy ? "生成を開始中…" : "動画を生成"} <ArrowRight />
        </Button>
      </div>
    </form>
  );
}
