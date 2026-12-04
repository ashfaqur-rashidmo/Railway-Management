import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "left",
  inverted = false,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  align?: "left" | "center";
  inverted?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3",
        align === "center" && "items-center text-center",
        className
      )}
    >
      {eyebrow && (
        <span
          className={cn(
            "inline-flex items-center gap-2 text-xs font-semibold tracking-wide",
            inverted ? "text-emerald-200" : "text-rail"
          )}
        >
          <span className={cn("h-px w-5", inverted ? "bg-emerald-200" : "bg-signal")} />
          {eyebrow}
        </span>
      )}
      <h2
        className={cn(
          "max-w-2xl font-heading text-3xl font-bold leading-tight tracking-tight sm:text-4xl",
          inverted ? "text-white" : "text-slate-900"
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            "max-w-2xl text-sm leading-6 sm:text-base",
            inverted ? "text-emerald-100/80" : "text-slate-600"
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}
