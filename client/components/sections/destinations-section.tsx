import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { ButtonLink } from "@/components/ui/button-link";
import { destinations } from "@/lib/content";

export function DestinationsSection() {
  return (
    <section id="destinations" className="scroll-mt-16 bg-white py-20 sm:py-24">
      <Container>
        <div className="flex flex-wrap items-center justify-between gap-4 mb-10 sm:flex-nowrap">
          <SectionHeading
            eyebrow="POPULAR ROUTES"
            title="Where are you heading today?"
          />
          <ButtonLink href="#search" variant="outline" className="hidden sm:inline-flex px-0 py-0 text-[12px] font-semibold text-rail hover:text-rail-soft border-none bg-transparent shadow-none">
            All routes <ArrowUpRight className="ml-1 size-3.5" />
          </ButtonLink>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          {destinations.map((destination, index) => (
            <a
              key={destination.city}
              href="#search"
              className={cn(
                "group relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-200",
                index === 0 ? "lg:col-span-2 lg:row-span-2" : ""
              )}
            >
              <Image
                src={destination.image}
                alt={`Train journey ${destination.city}`}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
                <p className="text-xs font-medium text-white/70 uppercase tracking-wider leading-tight">
                  {destination.city.split(" → ")[0]} · {destination.city.split(" → ")[1]}
                </p>
                <h3 className="mt-1 font-heading text-xl font-bold text-white leading-tight sm:text-2xl">
                  {destination.route.split(" · ")[0]}
                </h3>
                <p className="mt-1.5 text-sm text-white/70 leading-6">
                  {destination.route.split(" · ").slice(1).join(" · ")}
                </p>
              </div>
              <span className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-white/20 text-white backdrop-blur-sm shadow-lg">
                <ArrowUpRight className="size-4" />
              </span>
            </a>
          ))}
        </div>
      </Container>
    </section>
  );
}

function cn(...classes: (string | undefined | null | false)[]) {
  return classes.filter(Boolean).join(" ");
}
