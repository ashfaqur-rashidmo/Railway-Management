import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/container";

export function CtaSection() {
  return (
    <section className="scroll-mt-16 overflow-hidden bg-paper py-16 sm:py-24">
      <Container className="relative">
        {/* Photo bleeds to the right edge on large screens */}
        <div className="relative -mx-5 h-56 overflow-hidden sm:mx-0 sm:h-72 lg:absolute lg:inset-y-0 lg:right-5 lg:h-auto lg:w-[62%]">
          <Image
            src="/cta-train.jpg"
            alt="Bangladesh Railway locomotive at the platform"
            fill
            sizes="(max-width: 1024px) 100vw, 62vw"
            className="object-cover"
          />
        </div>

        <div className="relative z-10 mt-6 max-w-xl rounded-2xl border border-slate-200 bg-white p-7 shadow-[0_24px_60px_-24px_rgba(0,61,44,0.25)] sm:p-9 lg:my-14 lg:ml-0">
          <p className="text-sm font-medium text-rail">Book your next trip</p>
          <h2 className="mt-3 font-heading text-4xl font-medium leading-[1.12] tracking-tight text-slate-900 sm:text-5xl">
            Skip the queue at the counter.
          </h2>
          <p className="mt-4 text-base leading-7 text-slate-600">
            See live seats in every class, pay through SSLCommerz and get
            your PNR in minutes.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-5">
            <Link
              href="#search"
              className="inline-flex items-center gap-2 rounded-lg bg-rail px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rail-soft"
            >
              Search trains
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link
              href="/dashboard/passenger/chat"
              className="inline-flex items-center gap-1.5 rounded text-sm font-semibold text-rail transition hover:text-rail-soft"
            >
              Ask RailBondhu AI
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <p className="mt-7 border-t border-slate-100 pt-5 text-sm">
            <span className="font-bold text-slate-900">From ৳695</span>{" "}
            <span className="text-slate-500">
              Shovan Chair, Dhaka → Cox’s Bazar
            </span>
          </p>
        </div>
      </Container>
    </section>
  );
}
