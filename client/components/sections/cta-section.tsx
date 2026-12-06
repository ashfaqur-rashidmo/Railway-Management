import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { ButtonLink } from "@/components/ui/button-link";

export function CtaSection() {
  return (
    <section className="scroll-mt-16 bg-paper py-20 sm:py-24">
      <Container className="grid gap-12 lg:grid-cols-2 lg:gap-16 lg:items-center">
        <div className="flex flex-col gap-5">
          <SectionHeading
            eyebrow="Book your next trip"
            title="Skip the queue at the counter."
            description="See live seats in every class, pay through SSLCommerz and get your PNR in minutes."
          />
          <ButtonLink href="#search" variant="primary" className="mt-2 w-auto">
            Search trains <ArrowRight className="size-4" />
          </ButtonLink>
          <a href="#" className="text-sm font-semibold text-rail hover:text-rail-soft flex items-center gap-1">
            Ask RailBondhu AI <ArrowRight className="size-3.5" />
          </a>
          <div className="mt-auto pt-6 flex items-center gap-2 text-sm font-semibold text-rail">
            From ৳695
            <span className="text-slate-500 font-normal">Shovan Chair, Dhaka → Cox's Bazar</span>
          </div>
        </div>

        <div className="relative">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-slate-200 shadow-2xl">
            <Image
              src="/Photo.png"
              alt="Bangladesh Railway locomotive at the platform"
              fill
              sizes="(max-width: 1024px) 100vw, 45vw"
              className="object-cover"
            />
          </div>
        </div>
      </Container>
    </section>
  );
}
