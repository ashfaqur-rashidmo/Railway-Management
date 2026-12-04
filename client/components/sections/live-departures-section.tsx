import Image from "next/image";
import { Clock3, MapPin } from "lucide-react";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { StatusBadge } from "@/components/ui/status-badge";
import { departures, stationStats } from "@/lib/content";

export function LiveDeparturesSection() {
  return (
    <section className="bg-white py-20 sm:py-24">
      <Container>
        <SectionHeading
          eyebrow="Live from the station"
          title="Kamalapur, right now."
          description="A real-time look at what is leaving the busiest station in the country."
        />

        <div className="mt-10 grid gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-10">
          <div className="relative min-h-[320px]">
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-100 lg:aspect-auto lg:h-full">
              <Image
                src="/Photo___Kamalapur_Railway_Station.png"
                alt="Kamalapur railway station in Dhaka"
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover"
              />
            </div>
            <div className="absolute -bottom-5 -right-3 hidden w-40 overflow-hidden rounded-lg border-4 border-white shadow-lg sm:block lg:-right-8">
              <Image
                src="/Photo_2.png"
                alt="Kamalapur railway station signage"
                width={588}
                height={288}
                sizes="160px"
                className="h-24 w-full object-cover"
              />
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-lg bg-emerald-50 text-rail">
                  <Clock3 className="size-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Live departures</h3>
                  <p className="text-xs text-slate-500">Kamalapur station, Dhaka</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700">
                <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                Updated just now
              </span>
            </div>

            <ul className="divide-y divide-slate-100">
              {departures.map((departure) => (
                <li
                  key={departure.number}
                  className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5"
                >
                  <span className="w-14 shrink-0 font-mono text-sm font-semibold text-slate-900">
                    {departure.time}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900">
                      {departure.train}
                    </p>
                    <p className="text-xs text-slate-500">Train {departure.number}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="size-3.5" />
                    Platform {departure.platform}
                  </span>
                  <StatusBadge status={departure.status} />
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-14 grid gap-4 border-t border-slate-100 pt-8 sm:grid-cols-3">
          {stationStats.map((stat) => (
            <div key={stat.label} className="text-center sm:text-left">
              <p className="font-heading text-3xl font-bold text-rail">{stat.value}</p>
              <p className="mt-1 text-sm text-slate-500">{stat.label}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
