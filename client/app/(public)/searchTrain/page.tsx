"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Clock,
  MapPin,
  Search,
  TrainFront,
  Users,
  AlertCircle,
  AlertTriangle,
  Check,
  Ticket,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";

const classes = [
  { value: "Any class", label: "Any class" },
  { value: "Second Class", label: "Second Class" },
  { value: "Sleeper", label: "Sleeper" },
  { value: "AC 3 Tier", label: "AC 3 Tier" },
  { value: "AC 2 Tier", label: "AC 2 Tier" },
  { value: "AC First Class", label: "AC First Class" },
  { value: "Chair Car", label: "Chair Car" },
];

const passengerOptions = [
  { value: "1 passenger", label: "1 passenger" },
  { value: "2 passengers", label: "2 passengers" },
  { value: "3 passengers", label: "3 passengers" },
  { value: "4 passengers", label: "4 passengers" },
];

const statusStyles: Record<string, { bg: string; text: string; dot: string }> = {
  Available: { bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-500" },
  Limited: { bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500" },
  "Sold out": { bg: "bg-slate-100", text: "text-slate-500", dot: "bg-slate-400" },
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">{label}</span>
      {children}
    </div>
  );
}

function SelectControl({
  value,
  onChange,
  options,
  icon,
}: {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  icon?: React.ReactNode;
}) {
  return (
    <span className="relative flex h-12 items-center rounded-xl border border-slate-200 bg-white px-3 transition focus-within:border-rail focus-within:ring-2 focus-within:ring-rail/10">
      {icon && <span className="mr-2 shrink-0 text-slate-400">{icon}</span>}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full appearance-none bg-transparent pr-8 text-sm font-medium text-slate-800 outline-none"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 size-4 text-slate-400" />
    </span>
  );
}

function DateControl({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  const minDate = new Date().toISOString().split("T")[0];
  return (
    <Field label={label}>
      <span className="flex h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 transition focus-within:border-rail focus-within:ring-2 focus-within:ring-rail/10">
        <CalendarDays className="size-4 shrink-0 text-slate-400" />
        <input
          type="date"
          min={minDate}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full min-w-0 bg-transparent text-sm font-medium text-slate-800 outline-none cursor-pointer"
        />
      </span>
    </Field>
  );
}

export default function SearchTrainPage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState("");
  const [trainClass, setTrainClass] = useState(classes[0].value);
  const [passengers, setPassengers] = useState(passengerOptions[0].value);
  const [stations, setStations] = useState<string[]>([
    "Dhaka (Kamalapur)",
    "Chattogram",
    "Sylhet",
    "Rajshahi",
    "Khulna",
    "Bogura",
    "Comilla",
  ]);
  const [stationsLoading, setStationsLoading] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [searchResultsLoading, setSearchResultsLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const defaultFrom = stations[0] ?? "Dhaka (Kamalapur)";
  const defaultTo = stations[1] ?? "Chattogram";
  const today = new Date().toISOString().split("T")[0];
  const defaultDate = date || today;

  useEffect(() => {
    let cancelled = false;

    const loadStations = async () => {
      setStationsLoading(true);
      try {
        const data = await api.stations.list();
        if (cancelled) return;
        const names = (data.stations || data || []).map((s: any) => s.name);
        if (names.length > 0) {
          setStations(names);
        }
      } catch (err) {
        if (cancelled) return;
        console.warn("Failed to load stations from API:", err);
      } finally {
        if (cancelled) return;
        setStationsLoading(false);
      }
    };

    loadStations();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!date) setDate(today);
  }, []);

  function swapStations() {
    setFrom(to);
    setTo(to ? from : "");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearchError(null);
    setSearchResultsLoading(true);
    setHasSearched(true);

    const params: Record<string, string> = {
      origin: from || defaultFrom,
      destination: to || defaultTo,
      date: defaultDate,
      class: trainClass,
    };

    api.search
      .trains(params)
      .then((data: any) => {
        setResults(data.results || data || []);
        setSearchResultsLoading(false);
      })
      .catch((err) => {
        setSearchError(err.message || "Search failed. Please try again.");
        setSearchResultsLoading(false);
        setResults([]);
      });
  }

  function handleSearchAgain() {
    setSearchError(null);
    setSearchResultsLoading(true);
    setHasSearched(true);

    const params: Record<string, string> = {
      origin: from || defaultFrom,
      destination: to || defaultTo,
      date: defaultDate,
      class: trainClass,
    };

    api.search
      .trains(params)
      .then((data: any) => {
        setResults(data.results || data || []);
        setSearchResultsLoading(false);
      })
      .catch((err) => {
        setSearchError(err.message || "Search failed. Please try again.");
        setSearchResultsLoading(false);
        setResults([]);
      });
  }

  function handleBook(train: any) {
    // Store selected train in session storage for booking flow
    if (typeof window !== "undefined") {
      sessionStorage.setItem("selectedTrain", JSON.stringify(train));
    }
    // Navigate to a booking/checkout page (placeholder)
    alert(`Proceed to book ${train.trainName} (${train.trainNumber}) - ${train.departureTime} → ${train.arrivalTime}`);
  }

  const isValid = Boolean(from && to && defaultDate);

  return (
    <div className="min-h-full bg-paper">
      {/* Search Bar */}
      <section className="bg-rail-deep py-12 sm:py-16">
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="text-center mb-10">
            <h2 className="font-heading text-3xl font-bold text-white sm:text-4xl lg:text-5xl">
              Find your train
            </h2>
            <p className="mt-3 text-white/80 text-sm sm:text-base">
              Search available trains, check live seat availability and book your
              journey in minutes.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border border-white/20 bg-white/10 backdrop-blur-md p-5 sm:p-7 shadow-[0_25px_50px_-20px_rgba(0,0,0,0.4)]"
          >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end lg:gap-6">
              {/* From */}
              <div className="flex flex-col gap-1.5 sm:flex-1">
                <Field label="From">
                  <span className="flex h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 transition focus-within:border-rail focus-within:ring-2 focus-within:ring-rail/10">
                    <MapPin className="size-4 shrink-0 text-slate-400" />
                    <select
                      value={from || defaultFrom}
                      onChange={(event) => setFrom(event.target.value)}
                      aria-label="Departure station"
                      className="w-full appearance-none bg-transparent pr-8 text-sm font-medium text-slate-800 outline-none"
                    >
                      {stations.map((station) => (
                        <option key={station} value={station}>
                          {station}
                        </option>
                      ))}
                    </select>
                  </span>
                </Field>
              </div>

              {/* Swap button */}
              <button
                type="button"
                onClick={swapStations}
                aria-label="Swap departure and arrival stations"
                className="self-end sm:self-center mb-4 sm:mb-0 grid size-10 place-items-center rounded-full border border-white/30 bg-white text-rail shadow-sm transition hover:border-white/50 hover:bg-rail hover:text-white"
              >
                <ArrowRight className="size-5 rotate-180" />
              </button>

              {/* To */}
              <div className="flex flex-col gap-1.5 sm:flex-1">
                <Field label="To">
                  <span className="flex h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 transition focus-within:border-rail focus-within:ring-2 focus-within:ring-rail/10">
                    <MapPin className="size-4 shrink-0 text-slate-400" />
                    <select
                      value={to || defaultTo}
                      onChange={(event) => setTo(event.target.value)}
                      aria-label="Arrival station"
                      className="w-full appearance-none bg-transparent pr-8 text-sm font-medium text-slate-800 outline-none"
                    >
                      {stations.map((station) => (
                        <option key={station} value={station}>
                          {station}
                        </option>
                      ))}
                    </select>
                  </span>
                </Field>
              </div>

              {/* Date */}
              <div className="flex flex-col gap-1.5 sm:flex-1 lg:flex-0 lg:w-64">
                <DateControl
                  label="Journey date"
                  value={defaultDate}
                  onChange={setDate}
                />
              </div>

              {/* Class */}
              <div className="flex flex-col gap-1.5 sm:flex-1 lg:flex-0 lg:w-64">
                <Field label="Class">
                  <SelectControl
                    value={trainClass}
                    onChange={setTrainClass}
                    options={classes}
                    icon={<TrainFront className="size-4" />}
                  />
                </Field>
              </div>

              {/* Passengers */}
              <div className="flex flex-col gap-1.5 sm:flex-1 lg:flex-0 lg:w-64">
                <Field label="Passengers">
                  <SelectControl
                    value={passengers}
                    onChange={setPassengers}
                    options={passengerOptions}
                    icon={<Users className="size-4" />}
                  />
                </Field>
              </div>

              {/* Search button */}
              <div className="flex flex-col gap-1.5 sm:flex-0 sm:w-auto">
                <button
                  type="submit"
                  disabled={!isValid || stationsLoading || searchResultsLoading}
                  className={cn(
                    "w-full flex items-center justify-center gap-2 rounded-xl bg-rail px-6 py-4 text-sm font-semibold text-white shadow-sm transition",
                    !isValid || stationsLoading || searchResultsLoading
                      ? "bg-slate-400 cursor-not-allowed"
                      : "hover:bg-rail-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail"
                  )}
                >
                  {searchResultsLoading ? (
                    <Search className="size-5 animate-spin" />
                  ) : (
                    <Search className="size-5" />
                  )}
                  <span>Search trains</span>
                </button>
              </div>
            </div>

            {!isValid && (
              <div className="mt-4 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
                <AlertTriangle className="size-4" />
                <span>Please select departure and arrival stations.</span>
              </div>
            )}

            {searchError && (
              <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                <AlertCircle className="size-4" />
                <span>{searchError}</span>
              </div>
            )}
          </form>
        </div>
      </section>

      {/* Results */}
      <section className="py-12 sm:py-16">
        <div className="mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12">
          {!hasSearched ? (
            <div className="text-center py-20">
              <div className="flex items-center justify-center gap-3 mb-6 text-rail">
                <TrainFront className="size-6" />
                <span className="text-sm font-medium">Ready to search</span>
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-3">Enter your journey details above</h3>
              <p className="text-slate-500 max-w-md mx-auto">
                Select your departure and arrival stations, choose your travel date,
                and find available trains with live seat counts.
              </p>
            </div>
          ) : searchResultsLoading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Search className="size-8 animate-spin text-rail mb-4" />
              <p className="text-slate-500 text-sm">Searching for trains…</p>
            </div>
          ) : (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">
                    {results.length} train{results.length !== 1 ? "s" : ""} found
                  </h3>
                  <p className="text-sm text-slate-500">
                    {from || defaultFrom} → {to || defaultTo} · {defaultDate}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <span className="flex items-center gap-1">
                    <span className="size-1.5 rounded-full bg-emerald-500" /> Available
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="size-1.5 rounded-full bg-amber-500" /> Limited
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="size-1.5 rounded-full bg-slate-400" /> Sold out
                  </span>
                </div>
              </div>

              <div className="space-y-3">
                {results.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
                    <AlertTriangle className="size-8 mx-auto mb-3 text-slate-400" />
                    <h4 className="font-semibold text-slate-900">No trains found</h4>
                    <p className="text-sm text-slate-500 mt-1">
                      Try adjusting your search criteria or select a different date.
                    </p>
                    <button
                      onClick={handleSearchAgain}
                      className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-rail px-5 py-2.5 text-sm font-semibold text-white hover:bg-rail-soft"
                    >
                      <Search className="size-4" />
                      Search again
                    </button>
                  </div>
                ) : (
                  results.map((train) => {
                    const status = statusStyles[train.status] || statusStyles.Available;
                    return (
                      <div
                        key={train.id || train.trainNumber}
                        className="group relative flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm transition hover:border-rail/50"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <span className="font-mono text-sm font-semibold text-slate-900">
                              {train.trainNumber}
                            </span>
                            <span className="text-xs font-medium text-rail">{train.trainName}</span>
                          </div>
                          <div className="flex items-center justify-between gap-4 text-sm text-slate-600">
                            <div className="flex flex-col">
                              <span className="text-slate-400 text-xs">From</span>
                              <span className="font-medium">{train.origin}</span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-slate-400 text-xs">To</span>
                              <span className="font-medium">{train.destination}</span>
                            </div>
                            <div className="flex flex-col">
                              <span className="text-slate-400 text-xs">Date</span>
                              <span className="font-medium">{defaultDate}</span>
                            </div>
                          </div>
                          <div className="mt-3 flex items-center gap-4 text-sm text-slate-500">
                            <span className="flex items-center gap-1.5">
                              <Clock className="size-4" />
                              <span>{train.departureTime}</span>
                            </span>
                            <span className="w-8 flex items-center justify-center text-rail text-xs font-medium">
                              →
                            </span>
                            <span className="flex items-center gap-1.5">
                              <Clock className="size-4" />
                              <span>{train.arrivalTime}</span>
                            </span>
                            <span className="flex items-center gap-1.5">
                              <Ticket className="size-4" />
                              <span>{train.duration}</span>
                            </span>
                            <span className="flex items-center gap-1.5 ml-auto">
                              <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 {status.bg} {status.text} text-[10px] font-semibold">
                                <span className={`size-1.5 rounded-full ${status.dot}`} />
                                {train.availableSeats} seats
                              </span>
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-3">
                          <div className="text-right">
                            <span className="text-rail text-lg font-bold">৳{train.fare}</span>
                            <span className="text-[10px] text-slate-400 font-medium">per seat</span>
                          </div>
                          <button
                            onClick={() => handleBook(train)}
                            disabled={train.status === "Sold out"}
                            className={cn(
                              "flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition",
                              train.status === "Sold out"
                                ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                                : "bg-rail text-white shadow-sm hover:bg-rail-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail"
                            )}
                          >
                            {train.status === "Sold out" ? "Sold out" : (
                              <>
                                Book now <ArrowRight className="size-4" />
                              </>
                            )}
                          </button>
                          {train.status === "Limited" && (
                            <p className="text-[10px] text-amber-700 font-medium">Only a few seats left</p>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
