import Link from "next/link";
import { TrainFront } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-[9px] bg-rail shadow-sm",
        className
      )}
    >
      <TrainFront className="size-[19px] text-white" strokeWidth={2} aria-hidden="true" />
    </span>
  );
}

export function Brand({
  inverted = false,
  href = "/",
}: {
  inverted?: boolean;
  href?: string;
}) {
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label="RailBondhu home">
      <BrandMark />
      <span
        className={cn(
          "font-heading text-base font-bold leading-none tracking-tight",
          inverted ? "text-white" : "text-slate-900"
        )}
      >
        RailBondhu
      </span>
    </Link>
  );
}
