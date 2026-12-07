"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function parseDate(value: string): Date {
  const parsed = new Date(`${value}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date: Date, amount: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

type DateStripProps = {
  value: string;
  onChange: (date: string) => void;
  disabled?: boolean;
};

export function DateStrip({ value, onChange, disabled = false }: DateStripProps) {
  const selected = parseDate(value);
  const todayIso = toIsoDate(new Date());
  const days = Array.from({ length: 9 }, (_, index) => addDays(selected, index - 4));

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => onChange(toIsoDate(addDays(selected, -7)))}
        disabled={disabled}
        aria-label="Previous week"
        className="grid size-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-rail hover:text-rail disabled:cursor-not-allowed disabled:opacity-50"
      >
        <ChevronLeft className="size-4" />
      </button>

      <div className="flex flex-1 gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {days.map((day) => {
          const iso = toIsoDate(day);
          const isSelected = iso === value;
          const isToday = iso === todayIso;
          return (
            <button
              key={iso}
              type="button"
              onClick={() => onChange(iso)}
              disabled={disabled}
              aria-pressed={isSelected}
              className={cn(
                "flex min-w-[84px] flex-1 flex-col items-center rounded-xl border px-3 py-2.5 transition",
                isSelected
                  ? "border-rail bg-rail/5 text-rail shadow-[inset_0_0_0_1px_var(--color-rail)]"
                  : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50",
                disabled && "cursor-not-allowed opacity-60",
              )}
            >
              <span className="text-[10px] font-medium uppercase tracking-wide">
                {WEEKDAYS[day.getDay()]}
              </span>
              <span className="mt-0.5 text-sm font-bold leading-none">
                {day.getDate()} {MONTHS[day.getMonth()]}
              </span>
              <span
                className={cn(
                  "mt-1 text-[9px] font-medium",
                  isToday ? "text-signal" : "text-slate-400",
                )}
              >
                {isToday ? "Today" : day.getFullYear()}
              </span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => onChange(toIsoDate(addDays(selected, 7)))}
        disabled={disabled}
        aria-label="Next week"
        className="grid size-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:border-rail hover:text-rail disabled:cursor-not-allowed disabled:opacity-50"
      >
        <ChevronRight className="size-4" />
      </button>
    </div>
  );
}
