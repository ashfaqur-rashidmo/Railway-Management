"use client";

import Image from "next/image";
import { Check } from "lucide-react";
import { Container } from "@/components/ui/container";
import { TicketSearch } from "@/components/ticket-search";
import { paymentLogos } from "@/lib/content";

const PAYMENT_BADGES = [
  { name: "bKash", src: paymentLogos.bKash },
  { name: "Nagad", src: paymentLogos.Nagad },
  { name: "Rocket", src: paymentLogos.Rocket },
  { name: "VISA", src: paymentLogos.VISA },
  { name: "Mastercard", src: paymentLogos.Mastercard },
];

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
      <div className="absolute inset-0 bg-slate-950/55" />

      <Container className="relative flex flex-col items-center pb-14 pt-16 text-center sm:pb-16 sm:pt-24">
        <h1 className="max-w-4xl font-heading text-4xl font-medium leading-[1.08] tracking-tight text-white sm:text-6xl lg:text-[64px]">
          Book your Bangladesh train seat in minutes.
        </h1>

        <p className="mt-5 max-w-xl text-base leading-7 text-white/85 sm:text-lg">
          Compare intercity trains, see live seats in every class and pay
          securely. No queues at the counter.
        </p>

        <div className="mt-9 flex flex-col items-center gap-4">
          <div className="flex items-center gap-2.5 text-xs text-white/80">
            <span>Pay with</span>
            {PAYMENT_BADGES.map((logo) => (
              <span
                key={logo.name}
                className="rounded-md bg-white px-1.5 py-1"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={logo.src} alt={logo.name} className="h-4 w-auto object-contain" />
              </span>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-1.5 text-xs text-white/80">
            <span className="inline-flex items-center gap-1.5">
              <Check className="size-3.5" aria-hidden="true" />
              No overbooking, ever
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="size-3.5" aria-hidden="true" />
              Instant PNR on payment
            </span>
          </div>
        </div>

        <div className="mt-12 w-full max-w-6xl">
          <TicketSearch />
        </div>
      </Container>
    </section>
  );
}
