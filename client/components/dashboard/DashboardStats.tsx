"use client";

import { useEffect, useState } from "react";
import { CreditCard, MapPin, Ticket, TrainFront, CalendarRange, BadgeCheck, Wallet } from "lucide-react";
import { api } from "@/lib/api";
import { formatBdt } from "@/lib/format";

type Stats = {
  trains: number | null;
  stations: number | null;
  journeys: number | null;
  bookings: number | null;
  confirmed: number | null;
  payments: number | null;
  spent: number | null;
};

const EMPTY: Stats = {
  trains: null,
  stations: null,
  journeys: null,
  bookings: null,
  confirmed: null,
  payments: null,
  spent: null,
};

function journeyCount(trains: unknown[]): number {
  let count = 0;
  for (const train of trains as { route?: unknown[] }[]) {
    if (Array.isArray(train.route) && train.route.length > 1) {
      count += train.route.length - 1;
    }
  }
  return count;
}

/** Live count cards for the three role dashboards. */
export function DashboardStats({
  variant,
  email,
}: {
  variant: "admin" | "operator" | "passenger";
  email?: string;
}) {
  const [stats, setStats] = useState<Stats>(EMPTY);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [trainsRes, stationsRes, bookingsRes, paymentsRes] =
          await Promise.allSettled([
            api.trains.list(),
            api.stations.list(),
            variant === "passenger"
              ? email
                ? api.bookings.list({ email })
                : Promise.resolve({ count: 0, bookings: [] })
              : api.bookings.list({ all: true }),
            variant === "admin" ? api.payment.list() : Promise.resolve(null),
          ]);
        if (cancelled) return;

        const trains = trainsRes.status === "fulfilled" && Array.isArray(trainsRes.value)
          ? (trainsRes.value as unknown[])
          : [];
        const stationData =
          stationsRes.status === "fulfilled"
            ? ((stationsRes.value as { stations?: unknown[] }).stations ??
              stationsRes.value)
            : [];
        const bookingsData =
          bookingsRes.status === "fulfilled" ? bookingsRes.value : null;
        const bookings = bookingsData?.bookings ?? [];
        const confirmedBookings = bookings.filter(
          (b) => b.status === "CONFIRMED" || b.status === "PAID",
        );

        setStats({
          trains: trains.length,
          stations: Array.isArray(stationData) ? stationData.length : null,
          journeys: journeyCount(trains),
          bookings: bookingsData?.count ?? bookings.length,
          confirmed: confirmedBookings.length,
          payments:
            paymentsRes.status === "fulfilled" && paymentsRes.value
              ? paymentsRes.value.count
              : null,
          spent: confirmedBookings.reduce((sum, b) => sum + b.totalAmount, 0),
        });
      } catch {
        // Counts simply stay as em-dashes if the API is unreachable.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [variant, email]);

  const value = (n: number | null) => (n === null ? "—" : n.toLocaleString("en-US"));

  const cards =
    variant === "admin"
      ? [
          { label: "Trains", value: value(stats.trains), icon: TrainFront },
          { label: "Stations", value: value(stats.stations), icon: MapPin },
          { label: "Bookings", value: value(stats.bookings), icon: Ticket },
          { label: "Payments", value: value(stats.payments), icon: CreditCard },
        ]
      : variant === "operator"
        ? [
            { label: "Trains", value: value(stats.trains), icon: TrainFront },
            { label: "Journeys", value: value(stats.journeys), icon: CalendarRange },
            { label: "Bookings", value: value(stats.bookings), icon: Ticket },
            { label: "Confirmed", value: value(stats.confirmed), icon: BadgeCheck },
          ]
        : [
            { label: "My bookings", value: value(stats.bookings), icon: Ticket },
            { label: "Confirmed tickets", value: value(stats.confirmed), icon: BadgeCheck },
            {
              label: "Total spent",
              value: stats.spent === null ? "—" : formatBdt(stats.spent),
              icon: Wallet,
            },
          ];

  return (
    <section
      aria-label="Overview statistics"
      className="grid grid-cols-2 gap-4 xl:grid-cols-4"
    >
      {cards.map((card) => (
        <div
          key={card.label}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <span className="grid size-9 place-items-center rounded-lg bg-emerald-50 text-rail">
            <card.icon className="size-4.5" aria-hidden="true" />
          </span>
          <p className="mt-3 font-heading text-2xl font-bold text-slate-900">
            {card.value}
          </p>
          <p className="mt-0.5 text-sm text-slate-500">{card.label}</p>
        </div>
      ))}
    </section>
  );
}
