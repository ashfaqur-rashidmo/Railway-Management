"use client";

import { ChevronDown } from "lucide-react";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { ButtonLink } from "@/components/ui/button-link";
import { faqs } from "@/lib/content";

export function FaqSection() {
  return (
    <section id="help" className="scroll-mt-16 relative bg-white py-20 sm:py-24 overflow-hidden">
      {/* Striped header decoration */}
      <div className="absolute inset-x-0 top-0 h-[6px] bg-[repeating-linear-gradient(135deg,#e2e8f0,#e2e8f0_4px,#cbd5e1_4px,#cbd5e1_8px)]" aria-hidden="true" />

      <Container className="grid gap-12 lg:grid-cols-[0.85fr_1fr] lg:gap-16">
        <div>
          <SectionHeading
            eyebrow="HELP CENTRE"
            title="Frequently asked questions"
            description="Can't find an answer? Your booking details and PNR are always in My bookings."
          />
          <ButtonLink href="#contact" variant="outline" className="mt-6">
            Go to My bookings →
          </ButtonLink>
        </div>

        <div className="divide-y divide-slate-200 border-y border-slate-200">
          {faqs.map((faq, index) => (
            <details
              key={faq.question}
              className="group py-5"
              open={faq.open}
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-slate-900 marker:hidden">
                {faq.question}
                {faq.open ? (
                  <span className="text-rail">−</span>
                ) : (
                  <ChevronDown className="size-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
                )}
              </summary>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </Container>
    </section>
  );
}
