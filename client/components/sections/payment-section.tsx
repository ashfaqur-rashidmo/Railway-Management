import { LockKeyhole } from "lucide-react";
import { Container } from "@/components/ui/container";
import { SectionHeading } from "@/components/ui/section-heading";
import { paymentMethods, paymentLogos } from "@/lib/content";

function LogoBadge({ name }: { name: string }) {
  const src = paymentLogos[name as keyof typeof paymentLogos];
  if (!src) return null;
  return (
    <img
      src={src}
      alt={name}
      className="h-5 w-auto object-contain"
      decoding="async"
    />
  );
}

export function PaymentSection() {
  return (
    <section className="bg-white py-20 sm:py-24">
      <Container className="lg:grid lg:grid-cols-2 lg:gap-16 lg:items-start">
        <div className="mb-12 lg:mb-0 lg:w-3/5">
          <SectionHeading
            eyebrow="Payment"
            title="Pay the way you already pay."
            description="Every payment runs through SSLCommerz and is verified on our server before your seat is confirmed. No card details or PINs ever reach RailBondhu."
          />
          <div className="mt-8 flex items-center gap-1.5">
            <LockKeyhole className="size-3.5 text-rail" />
            <p className="text-sm font-medium text-slate-900">
              Secured by SSLCommerz
            </p>
          </div>
        </div>

        <div className="grid gap-4">
          {paymentMethods.map((method) => (
            <div
              key={method.category}
              className="grid grid-cols-3 items-center gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4"
            >
              <div className="col-span-1">
                <p className="text-sm font-semibold text-slate-900">{method.category}</p>
              </div>
              <div className="col-span-1">
                <p className="text-xs text-slate-500 leading-5">{method.description}</p>
              </div>
              <div className="col-span-1 flex justify-end gap-2">
                {method.logos.map((logo) => (
                  <LogoBadge key={logo} name={logo} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
