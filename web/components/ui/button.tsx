import * as React from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "outline" | "ghost";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 select-none whitespace-nowrap font-medium " +
  "rounded-[var(--radius-md)] transition-colors duration-[var(--dur-base)] [transition-timing-function:var(--ease-out)] " +
  "disabled:opacity-50 disabled:pointer-events-none " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 focus-visible:ring-offset-2 focus-visible:ring-offset-bg " +
  "active:scale-[0.98]";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-[#1741E0] shadow-[var(--shadow-cta)]",
  secondary: "bg-surface text-ink border border-border hover:bg-surface-2",
  outline: "border border-border text-ink hover:border-border-strong hover:bg-surface-2",
  ghost: "text-dim hover:text-ink hover:bg-surface-2",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-3.5 text-sm [&_svg]:size-4",
  md: "h-11 px-5 [&_svg]:size-4",
  lg: "h-13 px-7 text-base [&_svg]:size-5",
};

export interface ButtonProps extends React.ComponentProps<"button"> {
  variant?: Variant;
  size?: Size;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(base, "[&_svg]:shrink-0", sizes[size], variants[variant], className)}
      {...props}
    />
  ),
);
Button.displayName = "Button";
