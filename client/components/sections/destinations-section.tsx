import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { ButtonLink } from "@/components/ui/button-link";
import { destinations } from "@/lib/content";

export function DestinationsSection() {
  return (
    <section id="destinations" className="scroll-mt-16 bg-paper py-20 sm:py-24">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <SectionHeading
            eyebrow="Popular routes"
            title="Where are you heading today?"
            description="Discover the journeys travellers book most, from the capital to the hills and the coast."
          />
          <ButtonLink href="#search" variant="outline">
            View all routes
            <ArrowUpRight className="size-4" />
          </ButtonLink>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {destinations.map((destination) => (
            <a
              key={destination.city}
              href="#search"
              className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-200"
            >
              <Image
                src={destination.image}
                alt={`Train journey to ${destination.city}`}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-5">
                <div>
                  <p className="text-xs font-medium text-white/70">
                    {destination.route}
                  </p>
                  <h3 className="font-heading text-2xl font-bold text-white">
                    {destination.city}
                  </h3>
                </div>
                <span className="grid size-9 place-items-center rounded-full bg-white/20 text-white backdrop-blur-sm">
                  <ArrowUpRight className="size-4" />
                </span>
              </div>
            </a>
          ))}
        </div>
      </Container>
    </section>
  );
}
