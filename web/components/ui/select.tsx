import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/cn";

const field =
  "w-full appearance-none rounded-[var(--radius-md)] border border-border bg-surface text-ink " +
  "transition-colors duration-[var(--dur-base)] [transition-timing-function:var(--ease-out)] " +
  "focus:border-accent-line focus:outline-none focus:ring-2 focus:ring-accent/15 " +
  "disabled:opacity-50 disabled:pointer-events-none";

export interface SelectProps extends React.ComponentProps<"select"> {
  invalid?: boolean;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, invalid = false, children, ...props }, ref) => (
    <div className="relative">
      <select
        ref={ref}
        aria-invalid={invalid || undefined}
        className={cn(
          field,
          "h-11 pl-3.5 pr-9",
          invalid && "border-danger/60 focus:border-danger/60 focus:ring-danger/15",
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-faint"
      />
    </div>
  ),
);
Select.displayName = "Select";
