import { LockKeyhole } from "lucide-react";
import { Container } from "@/components/ui/container";
import { paymentMethods, paymentLogos } from "@/lib/content";

function LogoBadge({ name, large = false }: { name: string; large?: boolean }) {
  const src = paymentLogos[name as keyof typeof paymentLogos];
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={name}
      className={large ? "h-8 w-auto object-contain" : "h-6 w-auto object-contain"}
      decoding="async"
    />
  );
}

export function PaymentSection() {
  const [mobileBanking, cards, netBanking] = paymentMethods;

  return (
    <section className="bg-white py-16 sm:py-24">
      <Container className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div>
          <h2 className="max-w-md font-heading text-4xl font-medium leading-[1.12] tracking-tight text-slate-900 sm:text-5xl">
            Pay the way you already pay.
          </h2>
          <p className="mt-5 max-w-md text-base leading-7 text-slate-600">
            Every payment runs through SSLCommerz and is verified on our
            server before your seat is confirmed. No card details or PINs
            ever reach RailBondhu.
          </p>
          <p className="mt-6 flex items-center gap-1.5 text-sm font-medium text-rail">
            <LockKeyhole className="size-4" aria-hidden="true" />
            Secured by SSLCommerz
          </p>
        </div>

        <div className="min-w-0">
          {/* Mobile banking row */}
          <div className="grid grid-cols-[110px_repeat(3,1fr)] items-stretch border-t border-slate-200 sm:grid-cols-[150px_repeat(3,1fr)]">
            <div className="py-5 pr-3">
              <p className="text-sm font-semibold text-slate-900">{mobileBanking.category}</p>
              <p className="mt-0.5 text-xs text-slate-500">{mobileBanking.description}</p>
            </div>
            {mobileBanking.logos.map((logo) => (
              <div
                key={logo}
                className="flex items-center justify-center border-l border-slate-200 px-2 py-5"
              >
                <LogoBadge name={logo} large />
              </div>
            ))}
          </div>

          {/* Cards row */}
          <div className="grid grid-cols-[110px_repeat(3,1fr)] items-stretch border-t border-slate-200 sm:grid-cols-[150px_repeat(3,1fr)]">
            <div className="py-5 pr-3">
              <p className="text-sm font-semibold text-slate-900">{cards.category}</p>
              <p className="mt-0.5 text-xs text-slate-500">{cards.description}</p>
            </div>
            {cards.logos.map((logo) => (
              <div
                key={logo}
                className="flex items-center justify-center border-l border-slate-200 px-2 py-5"
              >
                <LogoBadge name={logo} large />
              </div>
            ))}
          </div>

          {/* Net banking row */}
          <div className="grid grid-cols-[110px_1fr] items-center gap-3 border-y border-slate-200 py-5 sm:grid-cols-[150px_1fr]">
            <p className="text-sm font-semibold text-slate-900">{netBanking.category}</p>
            <p className="text-sm text-slate-500">{netBanking.description}</p>
          </div>
        </div>
      </Container>
    </section>
  );
}
