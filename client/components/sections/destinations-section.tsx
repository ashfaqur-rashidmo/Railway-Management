import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { destinations } from "@/lib/content";
import { cn } from "@/lib/utils";

function searchHref(city: string): string {
  const [origin, destination] = city.split(" → ");
  const query = new URLSearchParams({
    origin: origin ?? "",
    destination: destination ?? "",
    date: new Date().toISOString().split("T")[0],
    class: "Any class",
    passengers: "1 passenger",
  });
  return `/searchTrain?${query.toString()}`;
}

export function DestinationsSection() {
  return (
    <section id="destinations" className="scroll-mt-16 bg-white py-16 sm:py-24">
      <Container>
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rail">
              Popular routes
            </p>
            <h2 className="mt-3 max-w-xl font-heading text-4xl font-medium leading-[1.12] tracking-tight text-slate-900 sm:text-5xl">
              Where are you heading today?
            </h2>
          </div>
          <Link
            href="/searchTrain"
            className="inline-flex items-center gap-1.5 pb-1 text-sm font-semibold text-rail transition hover:text-rail-soft"
          >
            All routes
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Mosaic: big card left (2 rows), wide card top-right, two small below. */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2 lg:gap-5">
          {destinations.map((destination, index) => (
            <Link
              key={destination.city}
              href={searchHref(destination.city)}
              className={cn(
                "group relative aspect-[4/3] overflow-hidden rounded-2xl bg-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail lg:aspect-auto lg:h-full lg:min-h-[220px]",
                index === 0 && "lg:col-span-2 lg:row-span-2",
                index === 1 && "lg:col-span-2",
              )}
            >
              <Image
                src={destination.image}
                alt={`Train journey ${destination.city}`}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 50vw"
                className="object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5">
                <h3
                  className={cn(
                    "font-heading font-medium text-white",
                    index === 0 ? "text-2xl sm:text-3xl" : "text-xl",
                  )}
                >
                  {destination.city}
                </h3>
                <p className="mt-0.5 text-xs text-white/75">{destination.native}</p>
                <p className="mt-1 text-xs text-white/65">{destination.route}</p>
              </div>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
}
