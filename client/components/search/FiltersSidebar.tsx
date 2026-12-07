"use client";

import { SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { Switch } from "@/components/ui/switch";
import { TRAIN_CLASSES } from "@/lib/train-classes";

type FiltersSidebarProps = {
  selectedClasses: string[];
  onToggleClass: (code: string) => void;
  additionalOnly: boolean;
  onAdditionalOnlyChange: (value: boolean) => void;
  onClear: () => void;
  className?: string;
};

export function FiltersSidebar({
  selectedClasses,
  onToggleClass,
  additionalOnly,
  onAdditionalOnlyChange,
  onClear,
  className,
}: FiltersSidebarProps) {
  const hasFilters = selectedClasses.length > 0 || additionalOnly;

  return (
    <aside
      className={cn(
        "rounded-xl border border-slate-200 bg-white p-4 shadow-sm",
        className,
      )}
      aria-label="Filter trains"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="size-4 text-slate-500" />
          <h2 className="text-sm font-bold text-slate-900">Filters</h2>
        </div>
        <button
          type="button"
          onClick={onClear}
          disabled={!hasFilters}
          className="text-xs font-medium text-slate-500 transition hover:text-rail disabled:cursor-not-allowed disabled:opacity-40"
        >
          Clear all
        </button>
      </div>

      <div className="mt-5">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Class
        </p>
        <div className="mt-2.5 space-y-2.5">
          {TRAIN_CLASSES.map((trainClass) => {
            const checked = selectedClasses.includes(trainClass.code);
            return (
              <label
                key={trainClass.code}
                className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-600 transition hover:text-slate-900"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => onToggleClass(trainClass.code)}
                  className="size-4 rounded border-slate-300 accent-[#0b6b50]"
                />
                <span>{trainClass.name}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="my-4 border-t border-slate-100" />

      <div className="flex items-center justify-between gap-3">
        <label
          htmlFor="additional-seats-only"
          className="cursor-pointer text-xs font-medium text-slate-700"
        >
          Additional seats only
        </label>
        <Switch
          id="additional-seats-only"
          checked={additionalOnly}
          onCheckedChange={(checked) => onAdditionalOnlyChange(checked)}
          aria-label="Show only trains with additional seats"
        />
      </div>

      <div className="my-4 border-t border-slate-100" />

      <button
        type="button"
        onClick={onClear}
        className="text-xs font-semibold text-rail transition hover:text-rail-soft hover:underline"
      >
        View all trains
      </button>
    </aside>
  );
}
