"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { ProcessingView } from "@/components/processing-view";
import { ResultView } from "@/components/result-view";
import { ErrorView } from "@/components/error-view";

import type { ProjectDTO } from "@/lib/serialize";

type SSE = {
  type: "snapshot" | "progress" | "log" | "done" | "error";
  status?: string;
  progress?: number;
  stage?: string | null;
  line?: string;
  durationSec?: number;
  sections?: number;
  slides?: number;
  message?: string;
  error?: string | null;
};

export function ProjectView({ project: initial }: { project: ProjectDTO }) {
  const router = useRouter();

  const [title, setTitle] = React.useState(initial.title);
  const [status, setStatus] = React.useState(initial.status);
  const [progress, setProgress] = React.useState(initial.job?.progress ?? 0);
  const [stage, setStage] = React.useState<string | null>(initial.job?.stage ?? null);
  const [error, setError] = React.useState<string | null>(initial.job?.error ?? null);
  const [retrying, setRetrying] = React.useState(false);
  const esRef = React.useRef<EventSource | null>(null);

  const listen = React.useCallback(() => {
    esRef.current?.close();
    const es = new EventSource(`/api/projects/${initial.id}/events`);
    esRef.current = es;

    es.onmessage = (ev) => {
      let m: SSE;
      try {
        m = JSON.parse(ev.data) as SSE;
      } catch {
        return;
      }

      switch (m.type) {
        case "snapshot":
          if (m.status) setStatus(m.status);
          if (typeof m.progress === "number") setProgress(m.progress);
          setStage(m.stage ?? null);
          if (m.error) setError(m.error);
          if (m.status === "done" || m.status === "error") {
            es.close();
            router.refresh();
          }
          break;
        case "progress":
          setStatus("processing");
          if (typeof m.progress === "number") setProgress(m.progress);
          if (m.stage !== undefined) setStage(m.stage ?? null);
          break;
        case "done":
          setProgress(100);
          setStatus("done");
          setStage("done");
          es.close();
          router.refresh();
          break;
        case "error":
          setError(m.message ?? "処理に失敗しました");
          setStatus("error");
          es.close();
          router.refresh();
          break;
        // "log" — ignored in this quiet UI
      }
    };

    es.onerror = () => {
      /* hold last known state; the browser auto-reconnects unless we closed it */
    };
  }, [initial.id, router]);

  React.useEffect(() => {
    if (status === "processing" || status === "queued") listen();
    return () => esRef.current?.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const retry = async (): Promise<void> => {
    setRetrying(true);
    setError(null);
    setProgress(0);
    setStage(null);
    setStatus("processing");
    try {
      const res = await fetch(`/api/projects/${initial.id}/generate`, { method: "POST" });
      if (!res.ok) {
        const e = (await res.json().catch(() => ({}))) as { error?: string };
        setError(e.error ?? "生成の開始に失敗しました");
        setStatus("error");
        return;
      }
      listen();
    } finally {
      setRetrying(false);
    }
  };

  const project: ProjectDTO = { ...initial, title, status };

  return (
    <div className="space-y-10">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm text-faint transition-colors duration-[var(--dur-base)] [transition-timing-function:var(--ease-out)] hover:text-ink"
      >
        <ArrowLeft className="size-4" aria-hidden /> ホーム
      </Link>

      {status === "processing" || status === "queued" ? (
        <ProcessingView progress={progress} stage={stage} />
      ) : status === "error" ? (
        <ErrorView message={error} onRetry={() => void retry()} retrying={retrying} />
      ) : status === "done" ? (
        <ResultView project={project} onTitleChange={setTitle} />
      ) : (
        <div className="mx-auto max-w-lg py-16 text-center">
          <p className="text-dim">準備ができました。</p>
          <button
            type="button"
            onClick={() => void retry()}
            className="mt-5 inline-flex h-11 items-center justify-center rounded-[var(--radius-md)] bg-accent px-5 font-medium text-white shadow-[var(--shadow-cta)] transition-colors duration-[var(--dur-base)] [transition-timing-function:var(--ease-out)] hover:bg-[#1741E0] active:scale-[0.98]"
          >
            生成を開始
          </button>
        </div>
      )}
    </div>
  );
}
