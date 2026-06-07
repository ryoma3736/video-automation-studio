"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ErrorView({
  message,
  onRetry,
  retrying = false,
}: {
  message: string | null;
  onRetry: () => void;
  retrying?: boolean;
}) {
  return (
    <div className="mx-auto max-w-lg rounded-[var(--radius-lg)] border border-danger/30 bg-danger-soft p-8 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-surface text-danger shadow-[var(--shadow-soft)]">
        <AlertTriangle className="size-6" aria-hidden />
      </span>
      <p className="mt-5 font-display text-lg font-semibold text-ink">生成に失敗しました</p>

      {message && (
        <pre className="mt-3 max-h-56 overflow-auto whitespace-pre-wrap text-left font-mono text-xs leading-relaxed text-dim">
          {message}
        </pre>
      )}

      <p className="mt-4 text-sm leading-relaxed text-dim">
        台本の内容や音声設定を見直すと解決することがあります。AI モードを使う場合は、
        ターミナルで <span className="font-mono text-ink">claude</span> にログイン済みか確認してください。
      </p>

      <Button className="mt-6" onClick={onRetry} disabled={retrying}>
        <RotateCcw /> {retrying ? "再試行中…" : "やり直す"}
      </Button>
    </div>
  );
}
