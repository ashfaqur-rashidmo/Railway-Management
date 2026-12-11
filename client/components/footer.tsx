import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Brand } from "@/components/ui/brand";
import { footerColumns, footerSocials, paymentLogos } from "@/lib/content";
import { SubscribeForm } from "@/components/subscribe-form";

function LogoBadge({ name }: { name: string }) {
  const src = paymentLogos[name as keyof typeof paymentLogos];
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={name}
      className="h-5 w-auto object-contain"
      decoding="async"
    />
  );
}

const paymentLogosList = ["bKash", "Nagad", "Rocket", "VISA", "Mastercard", "Amex"];

function searchHref(destination: string): string {
  const query = new URLSearchParams({
    origin: "Dhaka",
    destination,
    date: new Date().toISOString().split("T")[0],
    class: "Any class",
    passengers: "1 passenger",
  });
  return `/searchTrain?${query.toString()}`;
}

const LINK_HREFS: Record<string, string> = {
  "Search trains": "/searchTrain",
  "My bookings": "/dashboard/passenger/bookings",
  "Create an account": "/signup",
  "Dhaka → Chattogram": searchHref("Chattogram"),
  "Dhaka → Cox's Bazar": searchHref("Cox's Bazar"),
  "Dhaka → Sylhet": searchHref("Sylhet"),
  "Dhaka → Rajshahi": searchHref("Rajshahi"),
  "How it works": "/#features",
  FAQ: "/#help",
  "Refund policy": "/#help",
  "Privacy policy": "#",
  "Terms of service": "#",
};

export function Footer() {
  const [travel, popularRoutes, help, company] = footerColumns;

  return (
    <footer id="contact" className="border-t border-slate-200 bg-white text-slate-900">
      <Container className="py-12 sm:py-16">
        {/* Brand + newsletter */}
        <div className="flex flex-wrap items-start justify-between gap-10">
          <div className="max-w-sm">
            <Brand />
            <p className="mt-5 text-sm leading-6 text-slate-600">
              Book intercity train seats across Bangladesh in a few taps.
              Real-time seat availability, secure payment and an instant PNR
              ticket.
            </p>
          </div>

          <div className="w-full max-w-md">
            <h3 className="text-sm font-bold text-slate-900">
              Eid and holiday rush alerts
            </h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              One email when booking opens for the busiest travel days. Nothing
              else.
            </p>
            <SubscribeForm />
          </div>
        </div>

        {/* Link columns */}
        <div className="mt-12 grid grid-cols-2 gap-10 border-t border-slate-200 pt-10 sm:grid-cols-3 lg:flex lg:gap-0">
          {[travel, popularRoutes, help, company].map((column) => (
            <div key={column.title} className="lg:flex-1">
              <h3 className="text-sm font-medium text-slate-500">{column.title}</h3>
              <ul className="mt-4 space-y-3">
                {column.links.map((link) => (
                  <li key={link}>
                    <Link
                      href={LINK_HREFS[link] ?? "#"}
                      className="text-sm text-slate-700 transition-colors hover:text-rail"
                    >
                      {link}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div aria-hidden="true" className="hidden w-px bg-slate-200 lg:block" />

          <div className="lg:flex-1 lg:pl-10">
            <h3 className="text-sm font-medium text-slate-500">Support</h3>
            <ul className="mt-4 space-y-3 text-sm text-slate-700">
              <li>
                <Link href="/dashboard/passenger/chat" className="transition-colors hover:text-rail">
                  RailBondhu AI · 24/7
                </Link>
              </li>
              <li>
                <Link href="/#help" className="transition-colors hover:text-rail">
                  Help centre
                </Link>
              </li>
              <li>
                <a href="mailto:support@railbondhu.com" className="transition-colors hover:text-rail">
                  support@railbondhu.com
                </a>
              </li>
            </ul>
            <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
              {footerSocials.map((social) => (
                <a
                  key={social}
                  href="#"
                  className="text-slate-400 transition-colors hover:text-rail"
                >
                  {social}
                </a>
              ))}
            </p>
          </div>
        </div>

        {/* Payments + legal */}
        <div className="mt-12 border-t border-slate-200 pt-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <p className="text-xs font-medium text-slate-500">Payments</p>
              {paymentLogosList.map((logo) => (
                <LogoBadge key={logo} name={logo} />
              ))}
            </div>
            <p className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <LockKeyhole className="size-3.5 text-slate-400" aria-hidden="true" />
              Processed by SSLCommerz · No overbooking, ever
            </p>
          </div>

          <div className="mt-8 flex flex-col gap-2 border-t border-slate-200 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
            <p>
              © {new Date().getFullYear()} RailBondhu. Independent booking
              platform, not affiliated with Bangladesh Railway.
            </p>
            <p>Photos: Wikimedia Commons contributors (CC BY-SA / CC BY / CC0)</p>
          </div>
        </div>
      </Container>
    </footer>
  );
}
