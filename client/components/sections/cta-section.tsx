import Image from "next/image";
import { ArrowRight, TicketCheck } from "lucide-react";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { ButtonLink } from "@/components/ui/button-link";

export function CtaSection() {
  return (
    <section className="bg-rail py-20 text-white sm:py-24">
      <Container className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <div>
          <SectionHeading
            eyebrow="Ready when you are"
            title="Skip the queue at the station"
            description="Find your train, pick your seat and pay in a few taps. Your e-ticket is ready before you reach the platform."
            inverted
          />
          <ButtonLink href="#search" variant="white" className="mt-8">
            Book your ticket
            <ArrowRight className="size-4" />
          </ButtonLink>
        </div>

        <div className="relative">
          <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-white/15 shadow-2xl">
            <Image
              src="/Photo.png"
              alt="Bangladesh Railway locomotive at the platform"
              fill
              sizes="(max-width: 1024px) 100vw, 45vw"
              className="object-cover"
            />
          </div>
          <div className="absolute -bottom-5 -left-5 hidden items-center gap-3 rounded-lg bg-white px-4 py-3 text-slate-900 shadow-lg sm:flex">
            <span className="grid size-9 place-items-center rounded-lg bg-emerald-50 text-rail">
              <TicketCheck className="size-5" />
            </span>
            <div>
              <p className="text-xs text-slate-500">Your ticket</p>
              <p className="text-sm font-bold">Ready on your phone</p>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
