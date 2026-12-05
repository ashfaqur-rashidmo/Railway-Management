import Link from "next/link";
import { Construction } from "lucide-react";

/**
 * Temporary stand-in for dashboard screens that will be implemented
 * one by one later. Keeps the dashboard navigation working instead
 * of linking to pages that do not exist yet.
 */
export function PlaceholderPage({
  eyebrow,
  title,
  description,
  homeHref,
  homeLabel = "Back to overview",
}: {
  eyebrow: string;
  title: string;
  description: string;
  homeHref: string;
  homeLabel?: string;
}) {
  return (
    <div className="mx-auto grid max-w-6xl gap-6">
      <header className="grid gap-2">
        <p className="text-sm font-semibold text-rail">{eyebrow}</p>
        <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900">
          {title}
        </h1>
        <p className="max-w-2xl text-sm leading-6 text-slate-600">{description}</p>
      </header>

      <section className="grid gap-3 rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center shadow-sm sm:p-10">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-emerald-50 text-rail">
          <Construction className="size-6" aria-hidden="true" />
        </span>
        <h2 className="font-heading text-lg font-bold text-slate-900">
          Not implemented yet
        </h2>
        <p className="mx-auto max-w-md text-sm leading-6 text-slate-600">
          This screen is part of the dashboard layout only for now. It will
          be built and connected to its data one by one.
        </p>
        <Link
          href={homeHref}
          className="mt-2 inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-rail hover:underline"
        >
          {homeLabel} <span aria-hidden="true">→</span>
        </Link>
      </section>
    </div>
  );
}
