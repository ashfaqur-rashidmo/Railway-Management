import Image from "next/image";
import { Check } from "lucide-react";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { features, paymentLogos } from "@/lib/content";

export function BenefitsSection() {
  return (
    <section id="features" className="scroll-mt-16 bg-rail py-20 sm:py-24 text-white">
      <Container className="grid gap-12 lg:flex lg:items-center lg:gap-16">
        <div className="lg:w-1/2">
          <SectionHeading
            eyebrow="Three promises behind every booking"
            title="Built so the seat you pay for is the seat you get."
            inverted
          />
        </div>

        <div className="grid gap-5 md:grid-cols-3 lg:w-1/2">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className="relative flex flex-col gap-4 rounded-xl border border-white/20 bg-white/5 p-6 backdrop-blur-sm"
            >
              {index > 0 && (
                <div className="absolute -top-6 left-1/2 -translate-x-1/2 w-[1px] h-7 bg-white/30" aria-hidden="true" />
              )}

              <div className="flex items-center gap-3">
                {feature.badge ? (
                  <div className="relative">
                    <span className="grid size-9 place-items-center rounded-full bg-rail-soft text-white shadow-sm">
                      {feature.badge}
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    {feature.paymentLogos && (
                      <div className="flex items-center gap-1">
                        <img src={paymentLogos.bKash} alt="bKash" className="size-5" />
                        <img src={paymentLogos.Nagad} alt="Nagad" className="size-5" />
                        <img src={paymentLogos.Rocket} alt="Rocket" className="size-5" />
                        <img src={paymentLogos.VISA} alt="VISA" className="size-5" />
                        <span className="flex items-center gap-1 text-[10px] font-semibold text-white">
                          <Check className="size-3 text-rail-soft" /> Verified
                        </span>
                      </div>
                    )}
                  </div>
                )}
                <span className="text-[11px] font-medium text-white/60">{feature.badgeDetail}</span>
              </div>

              <h3 className="font-heading text-lg font-bold leading-snug">{feature.title}</h3>
              <p className="text-sm leading-6 text-white/60">{feature.description}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
