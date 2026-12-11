"use client";

import Link from "next/link";
import { ArrowRight, Minus, Plus } from "lucide-react";
import { Container } from "@/components/ui/container";
import { faqs } from "@/lib/content";

export function FaqSection() {
  return (
    <section id="help" className="scroll-mt-16 bg-white py-16 sm:py-24">
      <Container className="grid gap-12 lg:grid-cols-[0.85fr_1fr] lg:gap-16">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rail">
            Help centre
          </p>
          <h2 className="mt-3 font-heading text-4xl font-medium leading-[1.12] tracking-tight text-slate-900 sm:text-5xl">
            Frequently asked questions
          </h2>
          <p className="mt-5 max-w-md text-base leading-7 text-slate-600">
            Can’t find an answer? Your booking details and PNR are always
            in My bookings.
          </p>
          <Link
            href="/dashboard/passenger/bookings"
            className="mt-6 inline-flex items-center gap-1.5 rounded text-sm font-semibold text-rail transition hover:text-rail-soft"
          >
            Go to My bookings
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {faqs.map((faq) => (
            <details key={faq.question} className="group py-5" open={faq.open}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium text-slate-900 marker:hidden [&::-webkit-details-marker]:hidden">
                {faq.question}
                <span className="shrink-0 text-slate-500">
                  <Minus className="size-4 hidden group-open:block" aria-hidden="true" />
                  <Plus className="size-4 group-open:hidden" aria-hidden="true" />
                </span>
              </summary>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}
