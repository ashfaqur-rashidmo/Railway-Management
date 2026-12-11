"use client";

import { useRouter } from "next/navigation";
import { SearchBar } from "@/components/search/SearchBar";
import type { SearchParams } from "@/lib/train-search-types";

/** Hero booking card (Figma): Book a seat / Find my booking tabs + search. */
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
      className="overflow-hidden rounded-2xl bg-white text-left shadow-[0_32px_70px_-28px_rgba(0,0,0,0.5)]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 pt-4">
        <div className="flex gap-5">
          <button
            type="button"
            aria-pressed="true"
            className="-mb-px border-b-2 border-slate-900 pb-3 text-sm font-semibold text-slate-900"
          >
            Book a seat
          </button>
          <button
            type="button"
            aria-pressed="false"
            className="-mb-px border-b-2 border-transparent pb-3 text-sm font-medium text-slate-500 transition-colors hover:text-slate-800"
          >
            Find my booking
          </button>
        </div>
        <p className="hidden pb-3 text-xs text-slate-400 sm:block">
          One-way · up to 4 passengers per booking
        </p>
      </div>

      <div className="px-5 py-4 sm:px-6 sm:py-5">
        <SearchBar
          variant="hero"
          onSearch={handleSearch}
          className="border-0 bg-transparent p-0 shadow-none"
        />
      </div>
    </div>
  );
}
