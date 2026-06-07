"use client";

import { motion } from "motion/react";
import { Check } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/cn";
import { PIPELINE_STAGES } from "@/lib/constants";
import type { StageKey } from "@/lib/constants";

// Stages shown in the vertical tracker. "done" is the terminal marker, not a row.
const STEPS = PIPELINE_STAGES.filter((s) => s.key !== "done");

/** Human label for the line under the percentage. */
function activeLabel(stage: string | null): string {
  if (!stage) return "準備中…";
  const hit = PIPELINE_STAGES.find((s) => s.key === stage);
  return hit ? hit.label : stage;
}

export function ProcessingView({
  progress,
  stage,
}: {
  progress: number;
  stage: string | null;
}) {
  const curIdx = STEPS.findIndex((s) => s.key === (stage as StageKey));
  const finished = progress >= 100 || stage === "done";

  return (
    <div className="mx-auto max-w-lg py-12">
      <div className="text-center">
        <p className="font-display text-[length:var(--text-display)] font-semibold tabular-nums leading-none text-ink">
          {Math.round(progress)}
          <span className="text-dim">%</span>
        </p>
        <p className="mt-4 text-dim">{activeLabel(stage)}</p>
      </div>

      <Progress value={progress} className="mt-9" />

      <ul className="mt-10 space-y-1">
        {STEPS.map((s, i) => {
          const done = finished || (curIdx !== -1 && i < curIdx);
          const active = !finished && i === curIdx;
          return (
            <li
              key={s.key}
              className={cn(
                "flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 transition-colors duration-[var(--dur-base)] [transition-timing-function:var(--ease-out)]",
                active && "bg-surface shadow-[var(--shadow-soft)]",
              )}
            >
              <span
                className={cn(
                  "grid size-6 place-items-center rounded-full border text-xs",
                  done && "border-success/40 bg-success-soft text-success",
                  active && "border-accent-line bg-accent-soft text-accent-ink",
                  !done && !active && "border-border text-faint",
                )}
              >
                {done ? (
                  <Check className="size-3.5" aria-hidden />
                ) : active ? (
                  <motion.span
                    className="size-2 rounded-full bg-accent"
                    animate={{ opacity: [1, 0.3, 1] }}
                    transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
                  />
                ) : (
                  <span className="text-[0.7rem] tabular-nums">{i + 1}</span>
                )}
              </span>
              <span
                className={cn(
                  "text-sm",
                  done ? "text-dim" : active ? "font-medium text-ink" : "text-faint",
                )}
              >
                {s.label}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
