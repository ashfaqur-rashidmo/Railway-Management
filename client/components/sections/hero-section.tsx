import Image from "next/image";
import { Container } from "@/components/ui/container";
import { TicketSearch } from "@/components/ticket-search";

export function HeroSection() {
  return (
    <section id="home" className="relative isolate overflow-hidden bg-rail-deep">
      <Image
        src="/Hero.png"
        alt="View from a train window over green hills"
        fill
        priority
        sizes="100vw"
        className="object-cover"
      />
      <div className="absolute inset-0 bg-slate-950/70" />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/60 via-slate-950/30 to-rail-deep/80" />

      <Container className="relative flex flex-col items-center pb-16 pt-20 text-center sm:pt-24">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/85 backdrop-blur-sm">
          <span className="size-1.5 rounded-full bg-signal" />
          Bangladesh Railway, one search away
        </span>

        <h1 className="mt-6 max-w-3xl font-heading text-4xl font-bold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl">
          Book your Bangladesh train seat in minutes.
        </h1>

        <p className="mt-5 max-w-2xl text-base leading-7 text-white/75 sm:text-lg">
          Compare routes, check live seat availability and reserve your seat in a few
          taps. No queues, no hidden fees, just the journey ahead.
        </p>

        <div className="mt-10 w-full max-w-6xl text-left">
          <TicketSearch />
        </div>
      </Container>
    </section>
  );
}
