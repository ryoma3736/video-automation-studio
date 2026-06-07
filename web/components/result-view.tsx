"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Download, Pencil, Check, X, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IconButton } from "@/components/ui/icon-button";
import type { ProjectDTO } from "@/lib/serialize";

/** Aspect class derived from the rendered output (portrait by default). */
function aspectClass(p: ProjectDTO): string {
  const w = p.output?.width ?? p.width;
  const h = p.output?.height ?? p.height;
  return w >= h ? "aspect-video" : "aspect-[9/16]";
}

export function ResultView({
  project,
  onTitleChange,
}: {
  project: ProjectDTO;
  onTitleChange?: (title: string) => void;
}) {
  const router = useRouter();
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(project.title);
  const [saving, setSaving] = React.useState(false);

  const out = project.output;

  const save = async (): Promise<void> => {
    const next = draft.trim();
    if (!next || next === project.title) {
      setEditing(false);
      setDraft(project.title);
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/projects/${project.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: next }),
      });
      if (res.ok) {
        onTitleChange?.(next);
        setEditing(false);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto max-w-md space-y-7"
    >
      {/* Title — inline editable */}
      <div className="flex items-center justify-center gap-2">
        {editing ? (
          <div className="flex w-full items-center gap-2">
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void save();
                if (e.key === "Escape") {
                  setEditing(false);
                  setDraft(project.title);
                }
              }}
              autoFocus
              className="text-center font-display text-lg"
            />
            <IconButton label="保存" onClick={() => void save()} disabled={saving}>
              <Check />
            </IconButton>
            <IconButton
              label="取り消し"
              onClick={() => {
                setEditing(false);
                setDraft(project.title);
              }}
            >
              <X />
            </IconButton>
          </div>
        ) : (
          <>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">
              {project.title}
            </h1>
            <IconButton
              label="タイトルを編集"
              size="sm"
              onClick={() => {
                setDraft(project.title);
                setEditing(true);
              }}
            >
              <Pencil />
            </IconButton>
          </>
        )}
      </div>

      {/* The video — the centerpiece */}
      <video
        controls
        playsInline
        src={`/api/projects/${project.id}/video`}
        className={`mx-auto max-h-[80dvh] w-full ${aspectClass(project)} rounded-[var(--radius-xl)] border border-border bg-ink object-contain shadow-[var(--shadow-lift)]`}
      />

      {/* Metadata */}
      {out && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Badge>{Math.round(out.durationSec)} 秒</Badge>
          <Badge>{out.sections} 節</Badge>
          <Badge>{out.slides} 枚</Badge>
          <Badge tone="neutral">
            {out.width}×{out.height}
          </Badge>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-center gap-3">
        <a
          href={`/api/projects/${project.id}/video`}
          download={`${project.title || "video"}.mp4`}
          className="inline-flex h-13 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-accent px-7 text-base font-medium text-white shadow-[var(--shadow-cta)] transition-colors duration-[var(--dur-base)] [transition-timing-function:var(--ease-out)] hover:bg-[#1741E0] active:scale-[0.98] [&_svg]:size-5"
        >
          <Download aria-hidden /> 保存
        </a>
        <Button variant="ghost" size="lg" onClick={() => router.push("/")}>
          <RotateCcw /> もう一本
        </Button>
      </div>
    </motion.div>
  );
}
