import { Check } from "lucide-react";
import { Container } from "@/components/ui/container";
import { features, paymentLogos } from "@/lib/content";

/** White pill shown on top of each benefit column in the Figma design. */
function BenefitPill({ index }: { index: number }) {
  if (index === 1) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl bg-white px-3.5 py-2.5 shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={paymentLogos.bKash} alt="bKash" className="h-5 w-auto object-contain" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={paymentLogos.Nagad} alt="Nagad" className="h-5 w-auto object-contain" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={paymentLogos.VISA} alt="VISA" className="h-5 w-auto object-contain" />
        <span className="ml-1 inline-flex items-center gap-1 text-xs font-semibold text-rail">
          <Check className="size-3.5" aria-hidden="true" />
          Verified
        </span>
      </div>
    );
  }

  if (index === 2) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl bg-white px-3.5 py-2.5 shadow-sm">
        <span>
          <span className="block text-[9px] font-medium uppercase tracking-wider text-slate-400">
            PNR
          </span>
          <span className="font-mono text-sm font-bold tracking-[0.18em] text-slate-900">
            K7Q2XM
          </span>
        </span>
        <span className="text-right text-[10px] leading-tight text-slate-400">
          Sent by SMS
          <br />
          and email
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5 rounded-xl bg-white px-3.5 py-2.5 shadow-sm">
      <span className="flex gap-1" aria-hidden="true">
        <span className="grid size-6 place-items-center rounded-md bg-slate-100">
          <span className="size-1.5 rounded-full bg-slate-300" />
        </span>
        <span className="grid size-6 place-items-center rounded-md bg-slate-100">
          <span className="size-1.5 rounded-full bg-slate-300" />
        </span>
        <span className="grid size-6 place-items-center rounded-md bg-rail text-[10px] font-bold text-white">
          23
        </span>
      </span>
      <span>
        <span className="block text-xs font-bold text-slate-900">CHA-23</span>
        <span className="block text-[10px] text-slate-400">Held for you · 09:42</span>
      </span>
    </div>
  );
}

export function BenefitsSection() {
  return (
    <section id="features" className="scroll-mt-16 bg-rail-deep py-16 text-white sm:py-24">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="max-w-xl font-heading text-4xl font-medium leading-[1.12] tracking-tight sm:text-5xl">
            Built so the seat you pay for is the seat you get.
          </h2>
          <p className="pb-1 text-sm text-white/70">
            Three promises behind every booking.
          </p>
        </div>

        <div className="mt-12 grid gap-10 md:grid-cols-3 md:gap-0">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className="md:px-8 md:first:pl-0 md:last:pr-0 md:[&:not(:first-child)]:border-l md:[&:not(:first-child)]:border-white/20"
            >
              <div className="max-w-xs">
                <BenefitPill index={index} />
              </div>
              <h3 className="mt-6 font-heading text-xl font-semibold">
                {feature.title}
              </h3>
              <p className="mt-2 max-w-xs text-sm leading-6 text-white/65">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
