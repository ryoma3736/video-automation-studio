import Link from "next/link";
import { Play, LoaderCircle, AlertTriangle, Film } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ProjectDTO } from "@/lib/serialize";

const fmt = new Intl.DateTimeFormat("ja-JP", { month: "long", day: "numeric" });

/** Aspect ratio of the thumbnail well, derived from the project's output size. */
function aspect(p: ProjectDTO): string {
  const w = p.output?.width ?? p.width;
  const h = p.output?.height ?? p.height;
  return w >= h ? "aspect-video" : "aspect-[9/16]";
}

export function ProjectCard({ p }: { p: ProjectDTO }) {
  const statusBadge =
    p.status === "done" ? (
      <Badge tone="success">完成</Badge>
    ) : p.status === "processing" ? (
      <Badge tone="accent">生成中</Badge>
    ) : p.status === "error" ? (
      <Badge tone="danger">エラー</Badge>
    ) : (
      <Badge>下書き</Badge>
    );

  return (
    <Link href={`/projects/${p.id}`} className="block">
      <Card interactive className="overflow-hidden">
        <div className={`relative grid ${aspect(p)} place-items-center bg-surface-2`}>
          <span className="grid size-12 place-items-center rounded-full bg-surface text-faint shadow-[var(--shadow-soft)]">
            {p.status === "processing" ? (
              <LoaderCircle className="size-6 text-accent-ink" aria-hidden />
            ) : p.status === "error" ? (
              <AlertTriangle className="size-6 text-danger" aria-hidden />
            ) : p.status === "done" ? (
              <Play className="size-6 text-accent-ink" aria-hidden />
            ) : (
              <Film className="size-6" aria-hidden />
            )}
          </span>
          <span className="absolute right-3 top-3">{statusBadge}</span>
        </div>
        <div className="p-4">
          <p className="truncate font-display font-semibold text-ink">{p.title}</p>
          <p className="mt-1 text-xs text-faint">
            {fmt.format(new Date(p.createdAt))} · {p.mode === "short" ? "ショート" : "フル"}
          </p>
        </div>
      </Card>
    </Link>
  );
}
