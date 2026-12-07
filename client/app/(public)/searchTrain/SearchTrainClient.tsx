"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Ticket,
  TrainFront,
  X,
} from "lucide-react";
import { Container } from "@/components/ui/container";
import { SearchBar } from "@/components/search/SearchBar";
import { SearchResults } from "@/components/search/SearchResults";
import { DateStrip } from "@/components/search/DateStrip";
import { FiltersSidebar } from "@/components/search/FiltersSidebar";
import { useTrainSearch } from "@/hooks/useTrainSearch";
import { getClassLabel } from "@/lib/train-classes";
import type {
  SearchParams,
  SearchTab,
  TrainClassAvailability,
  TrainResult,
} from "@/lib/train-search-types";

function formatJourneyDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const popularRoutes = [
  { from: "Dhaka (Kamalapur)", to: "Cox's Bazar" },
  { from: "Dhaka (Kamalapur)", to: "Chattogram" },
  { from: "Dhaka (Kamalapur)", to: "Sylhet" },
  { from: "Dhaka (Kamalapur)", to: "Rajshahi" },
];

export function SearchTrainClient() {
  const {
    search,
    results,
    totalTrains,
    loading,
    error,
    message,
    hasSearched,
    isValid,
    submitSearch,
    changeDate,
    refresh,
  } = useTrainSearch();

  const [editing, setEditing] = useState(false);
  const [selectedClasses, setSelectedClasses] = useState<string[]>([]);
  const [additionalOnly, setAdditionalOnly] = useState(false);
  const [activeTab, setActiveTab] = useState<SearchTab>("all");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const filteredResults = useMemo(() => {
    let list = [...results];

    if (selectedClasses.length > 0) {
      list = list.filter((train) =>
        train.classes.some(
          (trainClass) =>
            selectedClasses.includes(trainClass.code) &&
            trainClass.availableSeats > 0,
        ),
      );
    }

    if (additionalOnly) {
      list = list.filter((train) => train.availableSeats > 5);
    }

    if (activeTab === "limited") {
      list = list.filter((train) =>
        train.classes.some(
          (trainClass) =>
            trainClass.availableSeats > 0 && trainClass.availableSeats <= 5,
        ),
      );
    }

    if (activeTab === "breakfast") {
      list = list.filter((train) =>
        train.amenities.some(
          (amenity) => amenity.toLowerCase() === "breakfast",
        ),
      );
    }

    if (activeTab === "fare") {
      list.sort((a, b) => a.minFare - b.minFare);
    } else {
      list.sort(
        (a, b) =>
          a.departureTime.localeCompare(b.departureTime) ||
          a.trainName.localeCompare(b.trainName),
      );
    }

    return list;
  }, [results, selectedClasses, additionalOnly, activeTab]);

  const handleSearch = useCallback(
    (params: SearchParams) => {
      submitSearch(params);
      setEditing(false);
      setActiveTab("all");
      setSelectedClasses([]);
      setAdditionalOnly(false);
    },
    [submitSearch],
  );

  const handleToggleClass = useCallback((code: string) => {
    setSelectedClasses((current) =>
      current.includes(code)
        ? current.filter((item) => item !== code)
        : [...current, code],
    );
  }, []);

  const handleClearFilters = useCallback(() => {
    setSelectedClasses([]);
    setAdditionalOnly(false);
    setActiveTab("all");
  }, []);

  const handleBook = useCallback(
    (train: TrainResult, trainClass: TrainClassAvailability) => {
      if (typeof window !== "undefined") {
        sessionStorage.setItem(
          "selectedTrain",
          JSON.stringify({ ...train, selectedClass: trainClass }),
        );
      }
      setNotice(
        `${train.trainName} · ${trainClass.name} · ৳${trainClass.fare.toLocaleString(
          "en-US",
        )} · ${train.departureTime} → ${train.arrivalTime}`,
      );
    },
    [],
  );

  const handlePopularRoute = useCallback(
    (from: string, to: string) => {
      submitSearch({
        origin: from,
        destination: to,
        date: search.date,
        class: "Any class",
        passengers: search.passengers,
      });
    },
    [search.date, search.passengers, submitSearch],
  );

  if (!hasSearched && !isValid) {
    return (
      <div className="min-h-full bg-paper">
        <section className="relative overflow-hidden bg-rail-deep pb-24 pt-16 sm:pt-20">
          <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-rail/40 blur-3xl" />
          <div className="pointer-events-none absolute -left-16 bottom-0 size-56 rounded-full bg-signal/20 blur-3xl" />
          <Container className="relative max-w-4xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/85 backdrop-blur-sm">
              <TrainFront className="size-3.5" />
              Bangladesh Railway, one search away
            </span>
            <h1 className="mt-5 font-heading text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Find your train
            </h1>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-white/75 sm:text-base">
              Search available intercity trains, compare fares and seat
              availability, then book your journey in minutes.
            </p>
          </Container>
        </section>

        <Container className="relative z-10 -mt-16 max-w-6xl pb-16">
          <SearchBar variant="light" onSearch={handleSearch} />

          <div className="mt-10">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Popular routes
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {popularRoutes.map((route) => (
                <button
                  key={`${route.from}-${route.to}`}
                  type="button"
                  onClick={() => handlePopularRoute(route.from, route.to)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:border-rail hover:text-rail"
                >
                  Dhaka <ArrowRight className="size-3 text-slate-400" />
                  {route.to}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              {
                title: "Live seat counts",
                description:
                  "See how many seats remain in every class before you book.",
              },
              {
                title: "Transparent fares",
                description:
                  "Compare Shovan, Snigdha and AC fares on every train.",
              },
              {
                title: "No overbooking",
                description:
                  "Your seat is allocated only after a verified payment.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-slate-200 bg-white p-4"
              >
                <CheckCircle2 className="size-4 text-rail" />
                <h3 className="mt-2 font-heading text-sm font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </Container>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-paper pb-16">
      <div className="border-b border-slate-200 bg-white">
        <Container className="py-4">
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-base font-bold text-slate-900 sm:text-lg">
                <span className="truncate">{search.origin}</span>
                <ArrowRight className="size-4 shrink-0 text-rail" />
                <span className="truncate">{search.destination}</span>
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="size-3.5" />
                  {formatJourneyDate(search.date)}
                </span>
                <span className="text-slate-300">·</span>
                <span>{getClassLabel(search.class)}</span>
                <span className="text-slate-300">·</span>
                <span>{search.passengers}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href="/"
                className="hidden rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:border-rail hover:text-rail sm:inline-flex"
              >
                Home
              </Link>
              <button
                type="button"
                onClick={() => setEditing((open) => !open)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rail px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-rail-soft"
              >
                {editing ? "Close" : "Edit search"}
              </button>
            </div>
          </div>

          {editing && (
            <div className="mt-3">
              <SearchBar
                variant="light"
                onSearch={handleSearch}
                initialFrom={search.origin}
                initialTo={search.destination}
                initialDate={search.date}
                initialClass={search.class}
                initialPassengers={search.passengers}
              />
            </div>
          )}
        </Container>
      </div>

      <Container className="pt-5">
        <DateStrip
          value={search.date}
          onChange={changeDate}
          disabled={loading}
        />

        <div className="mt-5 grid gap-5 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-6">
          <FiltersSidebar
            className="hidden lg:block"
            selectedClasses={selectedClasses}
            onToggleClass={handleToggleClass}
            additionalOnly={additionalOnly}
            onAdditionalOnlyChange={setAdditionalOnly}
            onClear={handleClearFilters}
          />

          <div className="min-w-0">
            {filtersOpen && (
              <div className="mb-4 lg:hidden">
                <div className="mb-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setFiltersOpen(false)}
                    className="text-xs font-semibold text-slate-500"
                  >
                    Close filters
                  </button>
                </div>
                <FiltersSidebar
                  selectedClasses={selectedClasses}
                  onToggleClass={handleToggleClass}
                  additionalOnly={additionalOnly}
                  onAdditionalOnlyChange={setAdditionalOnly}
                  onClear={handleClearFilters}
                />
              </div>
            )}

            <SearchResults
              results={filteredResults}
              totalTrains={totalTrains}
              loading={loading}
              error={error}
              message={message}
              hasSearched={hasSearched}
              activeTab={activeTab}
              onTabChange={setActiveTab}
              onBook={handleBook}
              onSearchAgain={refresh}
              onOpenFilters={() => setFiltersOpen(true)}
            />
          </div>
        </div>
      </Container>

      {notice && (
        <div className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-4 shadow-xl">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-rail/10 text-rail">
              <Ticket className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-900">
                Journey selected
              </p>
              <p className="mt-0.5 text-xs leading-5 text-slate-500">{notice}</p>
              <p className="mt-1 text-[11px] text-slate-400">
                Checkout is the next step of the booking flow.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Dismiss"
              className="grid size-7 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
