"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronRight,
  MapPin,
  Search,
  TrainFront,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api";

const classes = [
  "Any class",
  "Second Class",
  "Sleeper",
  "AC 3 Tier",
  "AC 2 Tier",
  "AC First Class",
  "Chair Car",
];

const passengerOptions = ["1 passenger", "2 passengers", "3 passengers", "4 passengers"];

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-xs font-medium text-slate-500 uppercase tracking-wider">{label}</span>
      {children}
    </label>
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
  options: string[];
  icon?: ReactNode;
}) {
  return (
    <span className="relative flex h-11 items-center rounded-lg border border-slate-200 bg-white px-3 transition focus-within:border-rail focus-within:ring-2 focus-within:ring-rail/10">
      {icon && <span className="mr-2 shrink-0 text-slate-400">{icon}</span>}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full appearance-none bg-transparent pr-5 text-sm font-medium text-slate-800 outline-none"
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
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
  return (
    <Field label={label}>
      <span className="flex h-11 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 transition focus-within:border-rail focus-within:ring-2 focus-within:ring-rail/10">
        <CalendarDays className="size-4 shrink-0 text-slate-400" />
        <input
          type="date"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full min-w-0 bg-transparent text-sm font-medium text-slate-800 outline-none"
        />
      </span>
    </Field>
  );
}

export function TicketSearch() {
  const [tripType, setTripType] = useState<"one-way" | "round-trip">("one-way");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [date, setDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [trainClass, setTrainClass] = useState(classes[0]);
  const [passengers, setPassengers] = useState(passengerOptions[0]);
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
  const router = useRouter();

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

  const defaultFrom = stations[0] ?? "Dhaka (Kamalapur)";
  const defaultTo = stations[1] ?? "Chattogram";

  function swapStations() {
    setFrom(to);
    setTo(from);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams({
      origin: from || defaultFrom,
      destination: to || defaultTo,
      date: date || new Date().toISOString().split("T")[0],
      class: trainClass,
    });
    router.push(`/searchTrain?${params.toString()}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      id="search"
      role="search"
      aria-label="Search train tickets"
      className="rounded-2xl border border-white/40 bg-white/90 backdrop-blur-md p-4 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.45)] sm:p-5"
    >
      <div className="flex items-center justify-between mb-5">
        <div className="flex gap-3 border-b-2 border-transparent pb-2">
          <button
            type="button"
            onClick={() => setTripType("one-way")}
            aria-pressed={tripType === "one-way"}
            className={cn(
              "text-sm font-semibold transition-colors pb-2",
              tripType === "one-way"
                ? "text-rail border-b-2 border-rail"
                : "text-slate-500 hover:text-slate-700"
            )}
          >
            Book a seat
          </button>
          <button
            type="button"
            onClick={() => setTripType("round-trip")}
            aria-pressed={tripType === "round-trip"}
            className={cn(
              "text-sm font-semibold transition-colors pb-2",
              tripType === "round-trip"
                ? "text-rail border-b-2 border-rail"
                : "text-slate-500 hover:text-slate-700"
            )}
          >
            Find my booking
          </button>
        </div>
        <p className="text-xs text-slate-400">
          One-way · up to 4 passengers per booking
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-12 lg:flex lg:items-end lg:gap-4">
        <div className="sm:col-span-4 lg:flex-2.4">
          <Field label="From">
            <span className="flex h-11 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 transition focus-within:border-rail focus-within:ring-2 focus-within:ring-rail/10">
              <MapPin className="size-4 shrink-0 text-slate-400" />
              <select
                value={from || defaultFrom}
                onChange={(event) => setFrom(event.target.value)}
                aria-label="Departure station"
                className="w-full appearance-none bg-transparent pr-8 text-sm font-medium text-slate-800 outline-none lg:pr-0"
              >
                {stations.map((station) => (
                  <option key={station} value={station}>
                    {station}
                  </option>
                ))}
              </select>
            </span>
          </Field>
          <button
            type="button"
            aria-label="Swap departure and arrival stations"
            className="mx-auto grid size-8 place-items-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-rail hover:bg-rail hover:text-white"
          >
            <ArrowLeftRight className="size-4" />
          </button>
          <Field label="To">
            <span className="flex h-11 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 transition focus-within:border-rail focus-within:ring-2 focus-within:ring-rail/10">
              <MapPin className="size-4 shrink-0 text-slate-400" />
              <select
                value={to || defaultTo}
                onChange={(event) => setTo(event.target.value)}
                aria-label="Arrival station"
                className="w-full appearance-none bg-transparent text-sm font-medium text-slate-800 outline-none"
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

        <div className="sm:col-span-3 lg:flex-1">
          <Field label="Journey date">
            <CalendarDays className="mx-auto size-5 text-slate-400" />
            <span className="text-[11px] text-slate-500">Wednesday</span>
            <input
              type="date"
              value={date}
              onChange={(event) => setDate(event.target.value)}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
          </Field>
        </div>

        <div className="sm:col-span-2 lg:flex-1">
          <Field label="Passengers">
            <Users className="mx-auto size-5 text-slate-400" />
            <span className="text-[11px] text-slate-500">Up to 4</span>
          </Field>
        </div>

        <div className="sm:col-span-3 lg:flex-1">
          <Field label="Class">
            <ChevronRight className="mx-auto size-5 text-slate-400" />
            <span className="text-[11px] text-slate-500">Shovan Chair to AC Berth</span>
          </Field>
        </div>

        <div className="sm:col-span-12 lg:flex-1 lg:max-w-[200px]">
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-rail px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rail-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail lg:w-auto"
          >
            <Search className="size-4" />
            Search trains
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-500">
        {["No booking fees", "Instant e-tickets", "24/7 support"].map((item) => (
          <span key={item} className="inline-flex items-center gap-1.5">
            <Check className="size-3.5 text-rail" />
            {item}
          </span>
        ))}
      </div>
    </form>
  );
}
