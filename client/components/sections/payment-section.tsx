import Image from "next/image";
import { LockKeyhole } from "lucide-react";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { paymentMethods } from "@/lib/content";

export function PaymentSection() {
  return (
    <section className="bg-paper py-20 sm:py-24">
      <Container>
        <SectionHeading
          eyebrow="Payment"
          title="Pay the way you already live"
          description="Use the mobile wallet you trust. Your seat is confirmed the moment your payment clears."
          align="center"
        />

        <div className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-3">
          {paymentMethods.map((method) => (
            <div
              key={method.name}
              className="flex flex-col items-center rounded-xl border border-slate-200 bg-white px-5 py-6 text-center"
            >
              <Image
                src={method.logo}
                alt={`${method.name} logo`}
                width={56}
                height={28}
                className="h-8 w-auto object-contain"
              />
              <h3 className="mt-4 text-base font-bold text-slate-900">{method.name}</h3>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                {method.description}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-6 flex items-center justify-center gap-1.5 text-xs text-slate-500">
          <LockKeyhole className="size-3.5 text-rail" />
          Encrypted checkout. We never store your wallet details.
        </p>
      </Container>
    </section>
  );
}
