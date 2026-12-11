"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChevronRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

const STATION_TABS = ["All", "Chattogram", "Cox's Bazar", "Sylhet", "Rajshahi"] as const;

const BEFORE_YOU_BOARD = [
  {
    title: "Arrive 30 minutes early",
    text: "Leave time for traffic and the entrance check.",
  },
  {
    title: "Bring ID for every passenger",
    text: "Names on the ticket are matched to an NID, passport or birth certificate.",
  },
  {
    title: "Find your coach",
    text: "Your ticket shows the coach letter (KA, KHA, GA) and seat. Coach plates are on each carriage.",
  },
  {
    title: "Boarding at the Airport?",
    text: "Many trains also stop at Dhaka Airport (Biman Bandar). Your ticket names your boarding station.",
  },
] as const;

type RouteStop = { station?: string; arrival?: string; departure?: string };
type Train = { _id?: string; id?: string; code?: string; name?: string; route?: RouteStop[] };

function trainIdOf(train: Train): string {
  return train._id ?? train.id ?? "";
}

export function LiveDeparturesSection() {
  const [activeTab, setActiveTab] = useState<(typeof STATION_TABS)[number]>("All");
  const [trains, setTrains] = useState<Train[]>([]);
  const [stationNames, setStationNames] = useState<Record<string, string>>({});
  const [seatsByTrain, setSeatsByTrain] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const [trainData, stationData] = await Promise.all([
          api.trains.list(),
          api.stations.list().catch(() => []),
        ]);
        if (cancelled) return;

        const trainList = (Array.isArray(trainData) ? trainData : []) as Train[];
        const stationList = (
          Array.isArray(stationData)
            ? stationData
            : ((stationData as { stations?: unknown }).stations ?? [])
        ) as { code?: string; name?: string }[];
        const names: Record<string, string> = {};
        for (const station of stationList) {
          if (station.code && station.name) names[station.code] = station.name;
        }
        setTrains(trainList);
        setStationNames(names);

        // Availability only for the earliest Kamalapur departures we
        // display (sorted by Dhaka departure time, like the board below).
        const dhkTime = (train: Train) => {
          const stop = train.route?.find((s) => s.station === "DHK");
          return stop?.departure ?? stop?.arrival ?? "99:99";
        };
        const departures = trainList
          .filter((train) => train.route?.some((stop) => stop.station === "DHK"))
          .sort((a, b) => dhkTime(a).localeCompare(dhkTime(b)))
          .slice(0, 18);
        const results = await Promise.allSettled(
          departures.map((train) => api.availability.get(trainIdOf(train))),
        );
        if (cancelled) return;
        const seats: Record<string, number> = {};
        results.forEach((result, index) => {
          if (result.status === "fulfilled") {
            const value = result.value as { availableSeats?: number };
            seats[trainIdOf(departures[index])] = value.availableSeats ?? 0;
          }
        });
        setSeatsByTrain(seats);
      } catch {
        // The section simply shows its empty state if the API is unreachable.
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const departures = useMemo(() => {
    return trains
      .map((train) => {
        const route = train.route ?? [];
        const dhkIndex = route.findIndex((stop) => stop.station === "DHK");
        if (dhkIndex < 0 || dhkIndex >= route.length - 1) return null;
        const lastCode = route[route.length - 1].station ?? "";
        return {
          train,
          time: route[dhkIndex].departure ?? route[dhkIndex].arrival ?? "—",
          destination: stationNames[lastCode] ?? lastCode,
        };
      })
      .filter((d): d is NonNullable<typeof d> => d !== null)
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [trains, stationNames]);

  const countFor = (tab: (typeof STATION_TABS)[number]) =>
    tab === "All"
      ? departures.length
      : departures.filter((d) => d.destination === tab).length;

  const visible = (activeTab === "All"
    ? departures
    : departures.filter((d) => d.destination === activeTab)
  ).slice(0, 6);

  const todayLabel = new Date().toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  return (
    <section className="scroll-mt-16 bg-white py-16 sm:py-24">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-heading text-4xl font-medium leading-[1.12] tracking-tight text-slate-900 sm:text-5xl">
            Kamalapur, right now.
          </h2>
          <p className="max-w-xs pb-1 text-sm leading-6 text-slate-500">
            Most intercity trains from Dhaka leave from Kamalapur Railway
            Station. See what is departing today, then pick your seat.
          </p>
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
          {/* Station photo + caption */}
          <div className="min-w-0">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-100">
              <Image
                src="/Photo___Kamalapur_Railway_Station.png"
                alt="Kamalapur railway station in Dhaka"
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover"
              />
            </div>
            <h3 className="mt-4 font-heading text-base font-bold text-slate-900">
              Kamalapur Railway Station, Dhaka
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              কমলাপুর রেলওয়ে স্টেশন
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Opened in 1969, designed by Daniel Dunham and Robert Boughey.
            </p>
          </div>

          {/* Departures board (plain list, like the Figma frame) */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-heading text-base font-bold text-slate-900">
                  Departures from Kamalapur
                </h3>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                  <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                  {todayLabel} · updated just now
                </p>
              </div>
              <Link
                href="/searchTrain"
                className="rounded text-xs font-semibold text-rail transition hover:text-rail-soft"
              >
                Full timetable →
              </Link>
            </div>

            <div
              role="tablist"
              aria-label="Filter departures by destination"
              className="mt-4 flex gap-1 overflow-x-auto border-b border-slate-200 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              {STATION_TABS.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === tab}
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    "-mb-px whitespace-nowrap border-b-2 px-2.5 py-2.5 text-sm transition-colors",
                    activeTab === tab
                      ? "border-rail font-semibold text-slate-900"
                      : "border-transparent font-medium text-slate-500 hover:text-slate-800",
                  )}
                >
                  {tab}{" "}
                  <span className="text-xs text-slate-400">{countFor(tab)}</span>
                </button>
              ))}
            </div>

            {loading ? (
              <div className="mt-4 grid gap-2" aria-busy="true">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-14 animate-pulse rounded-lg bg-slate-100" />
                ))}
              </div>
            ) : visible.length === 0 ? (
              <p className="py-8 text-sm text-slate-400">No departures found for this route today.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {visible.map(({ train, time, destination }) => {
                  const seats = seatsByTrain[trainIdOf(train)];
                  return (
                    <li key={trainIdOf(train)}>
                      <Link
                        href={`/searchTrain?origin=${encodeURIComponent(stationNames.DHK ?? "Dhaka (Kamalapur)")}&destination=${encodeURIComponent(destination)}&date=${new Date().toISOString().split("T")[0]}&class=Any%20class&passengers=1%20passenger`}
                        className="group flex items-center gap-4 py-3.5"
                      >
                        <span className="w-14 shrink-0 text-base font-medium tabular-nums text-slate-900">
                          {time}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-slate-900 group-hover:text-rail">
                            {train.name ?? train.code}
                          </span>
                          <span className="block text-xs text-slate-400">
                            to {destination}
                          </span>
                        </span>
                        <span
                          className={cn(
                            "inline-flex shrink-0 items-center gap-1.5 text-xs font-medium",
                            seats === undefined
                              ? "text-slate-400"
                              : seats === 0
                                ? "text-slate-400"
                                : seats <= 9
                                  ? "text-amber-600"
                                  : "text-emerald-600",
                          )}
                        >
                          <span
                            className={cn(
                              "size-1.5 rounded-full",
                              seats === undefined || seats === 0
                                ? "bg-slate-300"
                                : seats <= 9
                                  ? "bg-amber-500"
                                  : "bg-emerald-500",
                            )}
                            aria-hidden="true"
                          />
                          {seats === undefined
                            ? "— seats"
                            : seats === 0
                              ? "Sold out"
                              : seats <= 9
                                ? `${seats} left`
                                : `${seats} seats`}
                        </span>
                        <ChevronRight className="size-4 shrink-0 text-slate-300" aria-hidden="true" />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}

            <p className="border-t border-slate-100 pt-3 text-[11px] text-slate-400">
              Sample schedule for layout. Times and seats come from the live trips API.
            </p>
          </div>
        </div>

        {/* Before you board */}
        <div className="mt-14 grid gap-6 border-t border-slate-200 pt-8 sm:grid-cols-2 lg:grid-cols-5">
          <p className="font-heading text-sm font-bold text-slate-900">Before you board</p>
          {BEFORE_YOU_BOARD.map((tip, index) => (
            <div
              key={tip.title}
              className={cn(index > 0 && "lg:border-l lg:border-slate-200 lg:pl-6")}
            >
              <h3 className="text-sm font-semibold text-slate-900">{tip.title}</h3>
              <p className="mt-1.5 text-xs leading-5 text-slate-500">{tip.text}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
