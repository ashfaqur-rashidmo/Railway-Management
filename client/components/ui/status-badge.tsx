import { cn } from "@/lib/utils";
import type { DepartureStatus } from "@/lib/content";

const styles: Record<DepartureStatus, string> = {
  "On time": "bg-emerald-50 text-emerald-700",
  Delayed: "bg-amber-50 text-amber-700",
  Boarding: "bg-sky-50 text-sky-700",
  "Sold out": "bg-slate-100 text-slate-500",
  Left: "bg-slate-100 text-slate-500",
};

export function StatusBadge({ status }: { status: DepartureStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold",
        styles[status]
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}
