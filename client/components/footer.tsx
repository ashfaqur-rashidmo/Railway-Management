import { AtSign, Globe, MessageCircle, Play } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Brand } from "@/components/ui/brand";
import { footerColumns } from "@/lib/content";

const socials = [
  { label: "Website", icon: Globe },
  { label: "Messages", icon: MessageCircle },
  { label: "Updates", icon: AtSign },
  { label: "Videos", icon: Play },
];

export function Footer() {
  return (
    <footer id="contact" className="bg-[#0b1f18] text-white">
      <Container className="py-16">
        <div className="grid gap-12 lg:grid-cols-[1.3fr_2fr]">
          <div>
            <Brand inverted />
            <p className="mt-5 max-w-sm text-sm leading-6 text-emerald-100/60">
              A simpler way to book Bangladesh Railway journeys. Compare trains,
              choose your seat and travel with confidence.
            </p>
            <div className="mt-6 flex items-center gap-2">
              {socials.map(({ label, icon: Icon }) => (
                <a
                  key={label}
                  href="#"
                  aria-label={label}
                  className="grid size-9 place-items-center rounded-lg border border-white/15 text-emerald-100/80 transition-colors hover:border-white/40 hover:text-white"
                >
                  <Icon className="size-4" />
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
            {footerColumns.map((column) => (
              <div key={column.title}>
                <h3 className="text-sm font-bold">{column.title}</h3>
                <ul className="mt-4 space-y-3">
                  {column.links.map((link) => (
                    <li key={link}>
                      <a
                        href="#"
                        className="text-sm text-emerald-100/60 transition-colors hover:text-white"
                      >
                        {link}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-emerald-100/50">
          <p>© {new Date().getFullYear()} Bangladesh Railway Express Tickets.</p>
          <p>Made for the way Bangladesh travels.</p>
        </div>
      </Container>
    </footer>
  );
}
