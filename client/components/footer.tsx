import { Globe, MessageCircle, AtSign, Play, LockKeyhole } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Brand } from "@/components/ui/brand";
import { footerColumns, footerSocials, paymentLogos } from "@/lib/content";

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

const paymentLogosList = ["bKash", "Nagad", "Rocket", "VISA", "Mastercard", "Amex"];

export function Footer() {
  return (
    <footer id="contact" className="bg-white border-t border-slate-200 text-slate-900">
      <Container className="py-12 sm:py-16">
        <div className="grid gap-12 lg:grid-cols-4 lg:gap-12">
          {/* Brand column */}
          <div className="lg:col-span-1">
            <Brand />
            <p className="mt-5 max-w-sm text-sm leading-6 text-slate-600">
              Book intercity train seats across Bangladesh in a few taps.
              Real-time seat availability, secure payment and an instant PNR
              ticket.
            </p>
          </div>

          {/* Subscribe column */}
          <div className="lg:col-span-1">
            <h3 className="text-sm font-bold text-slate-900">
              Eid and holiday rush alerts
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              One email when booking opens for the busiest travel days. Nothing
              else.
            </p>
            <div className="mt-4 flex max-w-md">
              <input
                type="email"
                placeholder="Email address"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-rail focus:ring-2 focus:ring-rail/20"
              />
              <button className="rounded-lg bg-rail px-5 py-3 text-sm font-semibold text-white transition hover:bg-rail-soft">
                Subscribe
              </button>
            </div>
          </div>

          {/* Footer link columns */}
          {footerColumns.map((column) => (
            <div key={column.title} className="hidden lg:block">
              <h3 className="text-sm font-bold text-slate-900">{column.title}</h3>
              <ul className="mt-4 space-y-3">
                {column.links.map((link) => (
                  <li key={link}>
                    <a
                      href="#"
                      className="text-sm text-slate-500 transition-colors hover:text-rail"
                    >
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 border-t border-slate-200 pt-8">
          <div className="flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
            {/* Payments */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <p className="text-xs font-medium text-slate-500">Payments</p>
              <div className="flex flex-wrap gap-3">
                {paymentLogosList.map((logo) => (
                  <LogoBadge key={logo} name={logo} />
                ))}
              </div>
            </div>

            {/* Processed by */}
            <p className="text-xs text-slate-500 sm:order-last sm:text-right">
              <LockKeyhole className="mr-1.5 size-3.5 text-slate-400" />
              Processed by SSLCommerz · No overbooking, ever
            </p>
          </div>

          <div className="mt-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-slate-400">
            <p>
              © {new Date().getFullYear()} RailBondhu. Independent booking
              platform, not affiliated with Bangladesh Railway.
            </p>
            <p className="sm:text-right">
              Photos: Wikimedia Commons contributors (CC BY-SA / CC BY / CC0)
            </p>
          </div>
        </div>
      </Container>
    </footer>
  );
}
