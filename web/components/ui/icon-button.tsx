import * as React from "react";
import { cn } from "@/lib/cn";

type Size = "sm" | "md";
type Tone = "default" | "danger";

const sizes: Record<Size, string> = {
  sm: "size-9 sm:size-8 [&_svg]:size-4",
  md: "size-11 sm:size-9 [&_svg]:size-[1.125rem]",
};

const tones: Record<Tone, string> = {
  default: "text-faint hover:text-ink hover:bg-surface-2",
  danger: "text-faint hover:text-danger hover:bg-danger-soft",
};

export interface IconButtonProps extends Omit<React.ComponentProps<"button">, "aria-label"> {
  label: string;
  size?: Size;
  tone?: Tone;
}

export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ className, label, size = "md", tone = "default", type = "button", children, ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "grid place-items-center rounded-full transition-colors duration-[var(--dur-base)] [transition-timing-function:var(--ease-out)] " +
          "disabled:opacity-50 disabled:pointer-events-none " +
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-bg " +
          "[&_svg]:shrink-0",
        sizes[size],
        tones[tone],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  ),
);
IconButton.displayName = "IconButton";
