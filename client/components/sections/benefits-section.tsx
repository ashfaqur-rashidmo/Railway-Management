import { Ticket, Wallet } from "lucide-react";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { benefits } from "@/lib/content";

const icons = { ticket: Ticket, wallet: Wallet };

export function BenefitsSection() {
  return (
    <section id="how-it-works" className="scroll-mt-16 bg-white py-20 sm:py-24">
      <Container>
        <SectionHeading
          eyebrow="Why travel with us"
          title="Ride so the rest of your life is worth the trip."
          description="Everything you need for a smooth journey, from the first search to the moment you arrive."
          align="center"
        />

        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {benefits.map((benefit) => {
            const Icon = icons[benefit.icon];
            return (
              <div
                key={benefit.title}
                className="rounded-xl border border-slate-200 bg-white p-6 transition-shadow hover:shadow-lg sm:p-8"
              >
                <span className="grid size-11 place-items-center rounded-lg bg-emerald-50 text-rail">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-5 font-heading text-xl font-bold text-slate-900">
                  {benefit.title}
                </h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-slate-600">
                  {benefit.description}
                </p>
                <a
                  href="#search"
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-rail hover:underline"
                >
                  Learn more
                  <span aria-hidden="true">→</span>
                </a>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
