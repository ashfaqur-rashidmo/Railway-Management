"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  MapPin,
  Search,
  TrainFront,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";
import { SEARCH_CLASS_OPTIONS } from "@/lib/train-classes";
import type { SearchParams } from "@/lib/train-search-types";

const passengerOptions = [
  { value: "1 passenger", label: "1 passenger" },
  { value: "2 passengers", label: "2 passengers" },
  { value: "3 passengers", label: "3 passengers" },
  { value: "4 passengers", label: "4 passengers" },
];

const fallbackStations = [
  "Dhaka (Kamalapur)",
  "Chattogram",
  "Cox's Bazar",
  "Sylhet",
  "Rajshahi",
  "Khulna",
  "Bogura",
  "Comilla",
];

type SearchBarProps = {
  onSearch: (params: SearchParams) => void;
  initialFrom?: string;
  initialTo?: string;
  initialDate?: string;
  initialClass?: string;
  initialPassengers?: string;
  disabled?: boolean;
  variant?: "dark" | "light";
  className?: string;
};

function Field({
  label,
  children,
  variant = "dark",
}: {
  label: string;
  children: React.ReactNode;
  variant?: "dark" | "light";
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span
        className={cn(
          "text-[11px] font-medium uppercase tracking-wider",
          variant === "dark" ? "text-white/70" : "text-slate-500",
        )}
      >
        {label}
      </span>
      {children}
    </div>
  );
}

function SelectControl({
  value,
  onChange,
  options,
  icon,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  icon?: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <span className="relative flex h-12 items-center rounded-xl border border-slate-200 bg-white px-3 transition focus-within:border-rail focus-within:ring-2 focus-within:ring-rail/10">
      {icon && <span className="mr-2 shrink-0 text-slate-400">{icon}</span>}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
        className="w-full appearance-none bg-transparent pr-8 text-sm font-medium text-slate-800 outline-none disabled:cursor-not-allowed"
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
  value,
  onChange,
  variant,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  variant: "dark" | "light";
  disabled?: boolean;
}) {
  const minDate = new Date().toISOString().split("T")[0];
  return (
    <Field label="Journey date" variant={variant}>
      <span className="flex h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 transition focus-within:border-rail focus-within:ring-2 focus-within:ring-rail/10">
        <CalendarDays className="size-4 shrink-0 text-slate-400" />
        <input
          type="date"
          min={minDate}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          disabled={disabled}
          className="w-full min-w-0 cursor-pointer bg-transparent text-sm font-medium text-slate-800 outline-none disabled:cursor-not-allowed"
        />
      </span>
    </Field>
  );
}

export function SearchBar({
  onSearch,
  initialFrom = "",
  initialTo = "",
  initialDate = "",
  initialClass = "Any class",
  initialPassengers = "1 passenger",
  disabled = false,
  variant = "dark",
  className,
}: SearchBarProps) {
  const [from, setFrom] = useState(initialFrom);
  const [to, setTo] = useState(initialTo);
  const [date, setDate] = useState(initialDate);
  const [trainClass, setTrainClass] = useState(initialClass);
  const [passengers, setPassengers] = useState(initialPassengers);
  const [stations, setStations] = useState<string[]>(fallbackStations);
  const [stationsLoading, setStationsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadStations = async () => {
      setStationsLoading(true);
      try {
        const data = await api.stations.list();
        if (cancelled) return;
        const list = (data.stations || data || []) as { name?: string }[];
        const names = list.map((station) => station.name).filter(Boolean) as string[];
        if (names.length > 0) setStations(names);
      } catch (err) {
        if (!cancelled) {
          console.warn("Failed to load stations from API:", err);
        }
      } finally {
        if (!cancelled) setStationsLoading(false);
      }
    };
    loadStations();
    return () => {
      cancelled = true;
    };
  }, []);

  // Keep the form in sync when the page changes the active search.
  useEffect(() => {
    if (initialFrom) setFrom(initialFrom);
  }, [initialFrom]);
  useEffect(() => {
    if (initialTo) setTo(initialTo);
  }, [initialTo]);
  useEffect(() => {
    if (initialDate) setDate(initialDate);
  }, [initialDate]);
  useEffect(() => {
    if (initialClass) setTrainClass(initialClass);
  }, [initialClass]);
  useEffect(() => {
    if (initialPassengers) setPassengers(initialPassengers);
  }, [initialPassengers]);

  useEffect(() => {
    if (!date) setDate(new Date().toISOString().split("T")[0]);
  }, [date]);

  const defaultFrom = stations[0] ?? "Dhaka (Kamalapur)";
  const defaultTo =
    stations.find((station) => station !== defaultFrom) ?? "Chattogram";

  const handleSwap = useCallback(() => {
    setFrom(to || defaultTo);
    setTo(from || defaultFrom);
  }, [from, to, defaultFrom, defaultTo]);

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      onSearch({
        origin: from || defaultFrom,
        destination: to || defaultTo,
        date: date || new Date().toISOString().split("T")[0],
        class: trainClass,
        passengers,
      });
    },
    [from, to, date, trainClass, passengers, onSearch, defaultFrom, defaultTo],
  );

  const isValid = Boolean(from && to && date);

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "rounded-2xl border p-5 shadow-sm sm:p-6",
        variant === "dark"
          ? "border-white/20 bg-white/10 shadow-[0_25px_50px_-20px_rgba(0,0,0,0.4)] backdrop-blur-md"
          : "border-slate-200 bg-white",
        className,
      )}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:flex-wrap lg:items-end">
        {/* From */}
        <div className="min-w-0 lg:min-w-[180px] lg:flex-1">
          <Field label="From" variant={variant}>
            <span className="flex h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 transition focus-within:border-rail focus-within:ring-2 focus-within:ring-rail/10">
              <MapPin className="size-4 shrink-0 text-slate-400" />
              <select
                value={from || defaultFrom}
                onChange={(event) => setFrom(event.target.value)}
                aria-label="Departure station"
                className="w-full appearance-none bg-transparent pr-8 text-sm font-medium text-slate-800 outline-none"
                disabled={stationsLoading || disabled}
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
          onClick={handleSwap}
          aria-label="Swap departure and arrival stations"
          className="mb-1 grid size-10 shrink-0 place-items-center self-center rounded-full border border-slate-200 bg-white text-rail shadow-sm transition hover:border-rail hover:bg-rail hover:text-white disabled:cursor-not-allowed lg:mb-1"
          disabled={stationsLoading || disabled}
        >
          <ArrowRight className="size-5 rotate-180" />
        </button>

        {/* To */}
        <div className="min-w-0 lg:min-w-[180px] lg:flex-1">
          <Field label="To" variant={variant}>
            <span className="flex h-12 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 transition focus-within:border-rail focus-within:ring-2 focus-within:ring-rail/10">
              <MapPin className="size-4 shrink-0 text-slate-400" />
              <select
                value={to || defaultTo}
                onChange={(event) => setTo(event.target.value)}
                aria-label="Arrival station"
                className="w-full appearance-none bg-transparent pr-8 text-sm font-medium text-slate-800 outline-none"
                disabled={stationsLoading || disabled}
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
        <div className="min-w-0 lg:w-44">
          <DateControl
            value={date}
            onChange={setDate}
            variant={variant}
            disabled={disabled}
          />
        </div>

        {/* Class */}
        <div className="min-w-0 lg:w-40">
          <Field label="Class" variant={variant}>
            <SelectControl
              value={trainClass}
              onChange={setTrainClass}
              options={SEARCH_CLASS_OPTIONS}
              icon={<TrainFront className="size-4" />}
              disabled={disabled}
            />
          </Field>
        </div>

        {/* Passengers */}
        <div className="min-w-0 lg:w-40">
          <Field label="Passengers" variant={variant}>
            <SelectControl
              value={passengers}
              onChange={setPassengers}
              options={passengerOptions}
              icon={<Users className="size-4" />}
              disabled={disabled}
            />
          </Field>
        </div>

        {/* Search button */}
        <div className="flex flex-col gap-1.5 lg:shrink-0">
          <button
            type="submit"
            disabled={!isValid || stationsLoading || disabled}
            className={cn(
              "flex w-full items-center justify-center gap-2 rounded-xl bg-rail px-6 py-3 text-sm font-semibold text-white shadow-sm transition",
              !isValid || stationsLoading || disabled
                ? "cursor-not-allowed bg-slate-400"
                : "hover:bg-rail-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail",
            )}
          >
            <Search className="size-4" />
            <span>Search trains</span>
          </button>
        </div>
      </div>

      {!isValid && !disabled && (
        <div className="mt-4 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700">
          <AlertTriangle className="size-4" />
          <span>Please select departure and arrival stations.</span>
        </div>
      )}
    </form>
  );
}
