"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowLeftRight,
  CalendarDays,
  Check,
  ChevronDown,
  MapPin,
  Search,
  TrainFront,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

const stations = [
  "Dhaka (Kamalapur)",
  "Chattogram",
  "Sylhet",
  "Rajshahi",
  "Khulna",
  "Rangpur",
  "Bogura",
  "Maizdi Court",
  "Comilla",
];

const classes = [
  "Any class",
  "Second Class",
  "Sleeper",
  "AC 3 Tier",
  "AC 2 Tier",
  "AC First Class",
  "Chair Car",
];

const passengerOptions = ["1 adult", "2 adults", "3 adults", "4 adults"];

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1.5 block text-xs font-medium text-slate-500">{label}</span>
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
  const [from, setFrom] = useState(stations[0]);
  const [to, setTo] = useState(stations[1]);
  const [date, setDate] = useState("");
  const [returnDate, setReturnDate] = useState("");
  const [trainClass, setTrainClass] = useState(classes[0]);
  const [passengers, setPassengers] = useState(passengerOptions[0]);

  function swapStations() {
    setFrom(to);
    setTo(from);
  }

  // Connect to the booking API once its endpoint is available.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
  }

  return (
    <form
      onSubmit={handleSubmit}
      id="search"
      role="search"
      aria-label="Search train tickets"
      className="scroll-mt-24 rounded-xl border border-white/40 bg-white p-4 shadow-[0_30px_70px_-30px_rgba(0,0,0,0.55)] sm:p-5"
    >
      <div className="mb-4 flex items-center gap-5 border-b border-slate-100">
        {(
          [
            ["one-way", "One way"],
            ["round-trip", "Round trip"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            onClick={() => setTripType(value)}
            aria-pressed={tripType === value}
            className={cn(
              "relative pb-3 text-sm font-semibold transition-colors",
              tripType === value
                ? "text-rail"
                : "text-slate-400 hover:text-slate-700"
            )}
          >
            {label}
            {tripType === value && (
              <span className="absolute inset-x-0 -bottom-px h-0.5 rounded-full bg-rail" />
            )}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:flex lg:items-end">
        <div className="relative grid gap-3 sm:col-span-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] lg:flex-[2.4] lg:items-end">
          <Field label="From">
            <span className="flex h-11 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 transition focus-within:border-rail focus-within:ring-2 focus-within:ring-rail/10">
              <MapPin className="size-4 shrink-0 text-slate-400" />
              <select
                value={from}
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
            onClick={swapStations}
            aria-label="Swap departure and arrival stations"
            className="absolute right-3 top-8 z-10 grid size-9 place-items-center rounded-full border border-slate-200 bg-white text-rail shadow-sm transition hover:border-rail hover:bg-rail hover:text-white lg:static lg:right-auto lg:top-auto lg:mx-auto"
          >
            <ArrowLeftRight className="size-4" />
          </button>

          <Field label="To">
            <span className="flex h-11 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 transition focus-within:border-rail focus-within:ring-2 focus-within:ring-rail/10">
              <MapPin className="size-4 shrink-0 text-slate-400" />
              <select
                value={to}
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

        <div className="lg:flex-1">
          <DateControl label="Journey date" value={date} onChange={setDate} />
        </div>

        {tripType === "round-trip" && (
          <div className="lg:flex-1">
            <DateControl label="Return date" value={returnDate} onChange={setReturnDate} />
          </div>
        )}

        <div className="lg:flex-1">
          <Field label="Class">
            <SelectControl
              value={trainClass}
              onChange={setTrainClass}
              options={classes}
              icon={<TrainFront className="size-4" />}
            />
          </Field>
        </div>

        <div className="lg:flex-1">
          <Field label="Passengers">
            <SelectControl
              value={passengers}
              onChange={setPassengers}
              options={passengerOptions}
              icon={<Users className="size-4" />}
            />
          </Field>
        </div>

        <button
          type="submit"
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-rail px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-rail-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail lg:w-auto"
        >
          <Search className="size-4" />
          Search trains
        </button>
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
