import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-xl bg-rail shadow-sm",
        className
      )}
    >
      <svg viewBox="0 0 32 32" className="size-6" aria-hidden="true">
        <path
          d="M8.5 9.2C8.5 6.9 10.4 5 12.7 5h6.6c2.3 0 4.2 1.9 4.2 4.2V19H8.5V9.2Z"
          fill="#f7f9f7"
        />
        <rect x="11" y="8.5" width="4" height="4" rx="1" fill="#0b6b50" />
        <rect x="17" y="8.5" width="4" height="4" rx="1" fill="#0b6b50" />
        <path d="M7 16.5h18" stroke="#e24a33" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M9 23.5h14" stroke="#f7f9f7" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Brand({ inverted = false }: { inverted?: boolean }) {
  return (
    <a href="#home" className="flex items-center gap-2.5" aria-label="Bangladesh Railway tickets home">
      <BrandMark />
      <span
        className={cn(
          "font-heading text-[15px] font-bold leading-4 tracking-tight",
          inverted ? "text-white" : "text-slate-900"
        )}
      >
        Bangladesh Railway
        <span
          className={cn(
            "block text-[10px] font-semibold tracking-[0.2em]",
            inverted ? "text-emerald-100/60" : "text-slate-500"
          )}
        >
          EXPRESS TICKETS
        </span>
      </span>
    </a>
  );
}
