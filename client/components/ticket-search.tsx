"use client";

import { useRouter } from "next/navigation";
import { SearchBar } from "@/components/search/SearchBar";
import type { SearchParams } from "@/lib/train-search-types";

export function TicketSearch() {
  const router = useRouter();

  const handleSearch = (params: SearchParams) => {
    const query = new URLSearchParams({
      origin: params.origin,
      destination: params.destination,
      date: params.date,
      class: params.class,
      passengers: params.passengers,
    });
    router.push(`/searchTrain?${query.toString()}`);
  };

  return (
    <div
      id="search"
      role="search"
      aria-label="Search train tickets"
      className="rounded-2xl border border-white/40 bg-white/95 p-4 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.45)] backdrop-blur-md sm:p-5"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex gap-3 border-b-2 border-transparent pb-1">
          <button
            type="button"
            className="border-b-2 border-rail pb-2 text-sm font-semibold text-rail transition-colors"
          >
            Book a seat
          </button>
          <button
            type="button"
            className="pb-2 text-sm font-semibold text-slate-500 transition-colors hover:text-slate-700"
          >
            Find my booking
          </button>
        </div>
        <p className="hidden text-xs text-slate-400 sm:block">
          One-way · up to 4 passengers per booking
        </p>
      </div>

      <SearchBar
        variant="light"
        onSearch={handleSearch}
        className="border-0 bg-transparent p-0 shadow-none"
      />

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
        {["No booking fees", "Instant e-tickets", "24/7 support"].map((item) => (
          <span key={item} className="inline-flex items-center gap-1.5">
            <span className="size-3.5 text-rail" aria-hidden="true">
              ✓
            </span>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}
