"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronRight, Clock, MapPin, Ticket, Users } from "lucide-react";
import { Container } from "@/components/ui/container";
import { paymentLogos } from "@/lib/content";

const stations = ["Dhaka (Kamalapur)", "Sylhet (Panchagarh)"];
const classes = ["Any class", "Second Class", "Sleeper", "AC 3 Tier", "AC First Class"];
const passengerOptions = ["1 passenger", "2 passengers", "3 passengers", "4 passengers"];

function Field({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">{label}</label>
      <span className="text-sm font-semibold text-slate-900">{value}</span>
      {children}
    </div>
  );
}

export function TicketSearch() {
  const [tripType, setTripType] = useState<"one-way" | "round-trip">("one-way");

  return (
    <form
      onSubmit={(e) => e.preventDefault()}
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
          <Field label="From" value={stations[0]}>
            <MapPin className="mx-auto size-5 text-slate-400" />
          </Field>
          <button
            type="button"
            aria-label="Swap departure and arrival stations"
            className="mx-auto grid size-8 place-items-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-rail hover:bg-rail hover:text-white"
          >
            <Ticket className="size-4" />
          </button>
          <Field label="To" value={stations[1]} />
        </div>

        <div className="sm:col-span-3 lg:flex-1">
          <Field label="Journey date" value="Wed, 18 Nov">
            <Clock className="mx-auto size-5 text-slate-400" />
            <span className="text-[11px] text-slate-500">Wednesday</span>
          </Field>
        </div>

        <div className="sm:col-span-2 lg:flex-1">
          <Field label="Passengers" value={passengerOptions[0]}>
            <Users className="mx-auto size-5 text-slate-400" />
            <span className="text-[11px] text-slate-500">Up to 4</span>
          </Field>
        </div>

        <div className="sm:col-span-3 lg:flex-1">
          <Field label="Class" value={classes[0]}>
            <ChevronRight className="mx-auto size-5 text-slate-400" />
            <span className="text-[11px] text-slate-500">Shovan Chair to AC Berth</span>
          </Field>
        </div>

        <div className="sm:col-span-12 lg:flex-1 lg:max-w-[200px]">
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-rail px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rail-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail lg:w-auto"
          >
            <ChevronRight className="size-4" />
            Search trains
          </button>
        </div>
      </div>
    </form>
  );
}

function cn(...classes: (string | undefined | null | false)[]) {
  return classes.filter(Boolean).join(" ");
}

export function HeroSection() {
  return (
    <section id="home" className="relative isolate overflow-hidden bg-rail-deep">
      <Image
        src="/Hero.png"
        alt="View from a train window over green hills and a waterfall"
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-slate-950/70" />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/30 to-rail-deep/80" />

      <Container className="relative flex flex-col items-center pt-20 pb-16 text-center sm:pt-24 sm:pb-20">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/85 backdrop-blur-sm">
          <span className="size-1.5 rounded-full bg-signal" />
          Bangladesh Railway, one search away
        </span>

        <h1 className="mt-6 max-w-3xl font-heading text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
          Book your Bangladesh train seat in minutes.
        </h1>

        <p className="mt-5 max-w-2xl text-base leading-7 text-white/75 sm:text-lg">
          Compare intercity trains, see live seats in every class and pay securely. No queues at the counter.
        </p>

        <div className="mt-10 flex flex-col items-center gap-3 text-left">
          <div className="flex items-center gap-3 text-xs text-white/70">
            <span className="text-rail-soft">Pay with</span>
            <div className="flex items-center gap-2">
              <img src={paymentLogos.bKash} alt="bKash" className="size-6" />
              <img src={paymentLogos.Nagad} alt="Nagad" className="size-6" />
              <img src={paymentLogos.Rocket} alt="Rocket" className="size-6" />
              <img src={paymentLogos.VISA} alt="VISA" className="size-6" />
              <img src={paymentLogos.Mastercard} alt="Mastercard" className="size-6" />
            </div>
          </div>

          <div className="flex items-center gap-6 text-xs text-white/70">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-white/60">✓</span>
              No overbooking, ever
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-white/60">✓</span>
              Instant PNR on payment
            </div>
          </div>
        </div>

        <div className="mt-12 w-full max-w-5xl">
          <TicketSearch />
        </div>
      </Container>
    </section>
  );
}
