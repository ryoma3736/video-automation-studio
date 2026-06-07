import { cn } from "@/lib/cn";

/** Linear progress bar — fill animates via transform (compositor-only). */
export function Progress({ value, className }: { value: number; className?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("h-1 w-full overflow-hidden rounded-full bg-surface-2", className)}
    >
      <div
        className="h-full origin-left rounded-full bg-accent transition-transform duration-[var(--dur-base)] [transition-timing-function:var(--ease-out)]"
        style={{ transform: `scaleX(${pct / 100})` }}
      />
    </div>
  );
}
