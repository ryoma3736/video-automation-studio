"use client";

import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
  hint?: string;
}

export interface SegmentedProps<T extends string> {
  value: T;
  onChange: (value: T) => void;
  options: SegmentedOption<T>[];
  size?: "sm" | "md";
  equal?: boolean;
  className?: string;
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  size = "md",
  equal = false,
  className,
}: SegmentedProps<T>) {
  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex gap-1 rounded-[var(--radius-md)] bg-surface-2 p-1",
        equal && "w-full",
        className,
      )}
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const selected = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={selected}
            title={opt.hint}
            onClick={() => onChange(opt.value)}
            className={cn(
              "inline-flex items-center justify-center gap-2 rounded-[calc(var(--radius-md)-3px)] px-3 font-medium " +
                "transition-colors duration-[var(--dur-fast)] [transition-timing-function:var(--ease-out)] " +
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-1 focus-visible:ring-offset-surface-2 " +
                "[&_svg]:size-4 [&_svg]:shrink-0",
              size === "sm" ? "py-1.5 text-sm min-h-9" : "py-2 text-sm min-h-11 sm:min-h-9",
              equal && "flex-1",
              selected ? "bg-surface text-ink shadow-[var(--shadow-soft)]" : "text-dim hover:text-ink",
            )}
          >
            {Icon ? <Icon aria-hidden /> : null}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
