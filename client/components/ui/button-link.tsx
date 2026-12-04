import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "white" | "outline" | "ghost";

const variants: Record<Variant, string> = {
  primary:
    "bg-rail text-white shadow-sm hover:bg-rail-soft focus-visible:outline-rail",
  white:
    "bg-white text-rail-deep shadow-sm hover:bg-emerald-50 focus-visible:outline-white",
  outline:
    "border border-slate-200 bg-white text-slate-800 hover:border-rail hover:text-rail focus-visible:outline-rail",
  ghost:
    "text-rail hover:bg-emerald-50 focus-visible:outline-rail",
};

export function ButtonLink({
  href,
  variant = "primary",
  className,
  children,
}: {
  href: string;
  variant?: Variant;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2",
        variants[variant],
        className
      )}
    >
      {children}
    </a>
  );
}
