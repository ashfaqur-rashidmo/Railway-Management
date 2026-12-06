"use client";

import Image from "next/image";
import { useState } from "react";
import { Clock3 } from "lucide-react";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { departures, stationTabs, stationStats, beforeYouBoard } from "@/lib/content";

const statusStyles: Record<string, { bg: string; text: string; dot: string }> = {
  "On time": { bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-500" },
  Delayed: { bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500" },
  Boarding: { bg: "bg-sky-50", text: "text-sky-700", dot: "bg-sky-500" },
  "Sold out": { bg: "bg-slate-100", text: "text-slate-500", dot: "bg-slate-400" },
  Left: { bg: "bg-slate-100", text: "text-slate-500", dot: "bg-slate-400" },
};

function cn(...classes: (string | undefined | null | false)[]) {
  return classes.filter(Boolean).join(" ");
}

export function LiveDeparturesSection() {
  const [activeTab, setActiveTab] = useState<string>("All");

  return (
    <section className="scroll-mt-16 bg-white py-20 sm:py-24">
      <Container>
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6 mb-10">
          <div>
            <SectionHeading
              eyebrow="Live from the station"
              title="Kamalapur, right now."
              description="A real-time look at what is leaving the busiest station in the country."
            />
          </div>
          <div className="hidden lg:flex flex-col items-end gap-1">
            <a href="#" className="text-[12px] font-semibold text-rail hover:text-rail-soft">
              Full timetable →
            </a>
          </div>
        </div>

        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
          {/* Station image */}
          <div className="relative min-h-[340px]">
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-slate-100 lg:aspect-auto lg:h-full">
              <Image
                src="/Photo___Kamalapur_Railway_Station.png"
                alt="Kamalapur railway station in Dhaka"
                fill
                sizes="(max-width: 1024px) 100vw, 40vw"
                className="object-cover"
              />
            </div>
            <div className="mt-5">
              <h3 className="font-heading text-lg font-bold text-slate-900">
                Kamalapur Railway Station, Dhaka
              </h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                Opened in 1969, designed by Daniel Dunham and Robert Boughey.
              </p>
            </div>
          </div>

          {/* Departures board */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-lg bg-emerald-50 text-rail">
                  <Clock3 className="size-4" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Departures from Kamalapur</h3>
                  <p className="text-xs text-slate-500">Wed, 18 Nov · updated 2 min ago</p>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex px-5 py-3 border-b border-slate-100 bg-slate-50/50 sm:px-6">
              {stationTabs.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    "py-2 px-3 text-sm font-medium transition-colors border-b-2",
                    activeTab === tab
                      ? "border-rail text-rail"
                      : "border-transparent text-slate-500 hover:text-slate-700"
                  )}
                >
                  {tab}
                </button>
              ))}
            </div>

            <ul className="divide-y divide-slate-100">
              {departures.map((departure) => {
                const style = statusStyles[departure.status];
                return (
                  <li
                    key={departure.train}
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5"
                  >
                    <span className="w-16 shrink-0 font-mono text-sm font-semibold text-slate-900">
                      {departure.time}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {departure.train}
                      </p>
                      <p className="text-xs text-slate-500">→ {departure.to}</p>
                    </div>
                    <span className="ml-auto inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 {style.bg} {style.text} text-[11px] font-semibold">
                      <span className={`${style.dot} size-1.5 rounded-full`} />
                      {departure.seats}
                    </span>
                  </li>
                );
              })}
            </ul>

            <p className="px-5 py-4 text-[11px] text-slate-400 text-center">
              Sample schedule for layout. Times and seats come from the live trip API.
            </p>
          </div>
        </div>

        {/* Before you board */}
        <div className="mt-16 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {beforeYouBoard.map((tip) => (
            <div key={tip.title} className="rounded-xl border border-slate-200 bg-white p-5">
              <h4 className="font-heading text-sm font-bold text-slate-900">{tip.title}</h4>
              <p className="mt-1 text-sm leading-6 text-slate-600">{tip.description}</p>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
