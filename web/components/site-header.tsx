import Link from "next/link";
import { Clapperboard, Plus } from "lucide-react";

/**
 * Sticky top bar. Frosted off-white over the canvas, a single cobalt
 * logo mark + editorial wordmark, and one quiet "new" action on the right.
 */
export function SiteHeader({ showNew = true }: { showNew?: boolean }) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-bg/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-[var(--radius-md)] bg-accent text-white">
            <Clapperboard className="size-[18px]" aria-hidden />
          </span>
          <span className="font-display text-lg font-semibold tracking-tight text-ink">
            Video Automation Studio
          </span>
        </Link>
        {showNew && (
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-dim transition-colors duration-[var(--dur-base)] [transition-timing-function:var(--ease-out)] hover:text-ink"
          >
            <Plus className="size-4" aria-hidden /> 新規
          </Link>
        )}
      </div>
    </header>
  );
}
