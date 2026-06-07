import * as React from "react";
import { cn } from "@/lib/cn";

const field =
  "w-full rounded-[var(--radius-md)] border border-border bg-surface px-3.5 text-ink " +
  "placeholder:text-faint transition-colors duration-[var(--dur-base)] [transition-timing-function:var(--ease-out)] " +
  "focus:border-accent-line focus:outline-none focus:ring-2 focus:ring-accent/15 " +
  "disabled:opacity-50 disabled:pointer-events-none";

const invalidField = "border-danger/60 focus:border-danger/60 focus:ring-danger/15";

export interface InputProps extends React.ComponentProps<"input"> {
  invalid?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, invalid = false, ...props }, ref) => (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(field, "h-11", invalid && invalidField, className)}
      {...props}
    />
  ),
);
Input.displayName = "Input";

export interface TextareaProps extends React.ComponentProps<"textarea"> {
  invalid?: boolean;
}

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, invalid = false, ...props }, ref) => (
    <textarea
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(field, "min-h-[120px] py-2.5 leading-relaxed resize-y", invalid && invalidField, className)}
      {...props}
    />
  ),
);
Textarea.displayName = "Textarea";
