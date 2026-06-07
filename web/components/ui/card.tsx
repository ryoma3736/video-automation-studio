import * as React from "react";
import { cn } from "@/lib/cn";

export interface CardProps extends React.ComponentProps<"div"> {
  interactive?: boolean;
}

export function Card({ className, interactive = false, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-lg)] border border-border bg-surface",
        interactive &&
          "transition-colors duration-[var(--dur-base)] [transition-timing-function:var(--ease-out)] hover:border-border-strong hover:shadow-soft",
        className,
      )}
      {...props}
    />
  );
}

export function CardBody({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("p-6", className)} {...props} />;
}
