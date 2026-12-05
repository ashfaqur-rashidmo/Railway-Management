"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Brand } from "@/components/ui/brand";
import { Container } from "@/components/ui/container";
import { navLinks } from "@/lib/content";
import { AuthNavActions } from "@/components/auth/AuthNavActions";

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white">
      <Container className="grid h-16 grid-cols-[1fr_auto] items-center gap-4 lg:grid-cols-[1fr_auto_1fr]">
        <div className="flex items-center">
          <Brand />
        </div>

        <nav className="hidden items-center justify-center gap-9 lg:flex" aria-label="Main navigation">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              className="text-[13px] font-medium text-slate-500 transition-colors hover:text-slate-900"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center justify-end gap-1.5 lg:flex">
          <AuthNavActions />
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="navbar-mobile-nav"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          className="grid size-10 place-items-center justify-self-end rounded-lg border border-slate-200 text-slate-800 lg:hidden"
        >
          {menuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </Container>

      {menuOpen && (
        <nav
          id="navbar-mobile-nav"
          aria-label="Mobile navigation"
          className="border-t border-slate-200 bg-white px-5 pb-5 pt-2 lg:hidden"
        >
          {navLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href}
              onClick={() => setMenuOpen(false)}
              className="block rounded-lg px-3 py-3 text-sm font-medium text-slate-700"
            >
              {link.label}
            </Link>
          ))}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <AuthNavActions onNavigate={() => setMenuOpen(false)} />
          </div>
        </nav>
      )}
    </header>
  );
}
