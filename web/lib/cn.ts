import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Merge conditional + conflicting Tailwind classes (shadcn-style cn utility). */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
