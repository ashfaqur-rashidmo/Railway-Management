"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { api } from "@/lib/api";
import { TablePagination } from "@/components/dashboard/TablePagination";

type Stop = { station?: string; arrival?: string; departure?: string };
type TrainRow = {
  _id: string;
  code?: string;
  name?: string;
  route?: Stop[];
  classes?: { code?: string; name?: string }[];
};

type JourneyRow = {
  trainId: string;
  trainLabel: string;
  from: string;
  to: string;
  departure: string;
  arrival: string;
  classes: number;
};

/** Route segments derived from each train's route (admin/operator). */
export function JourneysTable() {
  const [rows, setRows] = useState<JourneyRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const load = useCallback(() => {
    api.trains
      .list()
      .then((data) => {
        const trains = (Array.isArray(data) ? data : []) as TrainRow[];
        const derived: JourneyRow[] = [];
        for (const train of trains) {
          const route = train.route ?? [];
          for (let i = 0; i < route.length - 1; i += 1) {
            derived.push({
              trainId: train._id,
              trainLabel: `${train.name ?? "Train"}${train.code ? ` · #${train.code}` : ""}`,
              from: route[i].station ?? "—",
              to: route[i + 1].station ?? "—",
              departure: route[i].departure ?? route[i].arrival ?? "—",
              arrival: route[i + 1].arrival ?? route[i + 1].departure ?? "—",
              classes: train.classes?.length ?? 0,
            });
          }
        }
        setRows(derived);
        setError(null);
      })
      .catch((err: unknown) => {
        setRows([]);
        setError(err instanceof Error ? err.message : "Could not load journeys.");
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!rows) return [];
    const needle = query.trim().toLowerCase();
    if (!needle) return rows;
    return rows.filter((r) =>
      `${r.trainLabel} ${r.from} ${r.to}`.toLowerCase().includes(needle),
    );
  }, [rows, query]);

  const PAGE_SIZE = 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-lg font-bold text-slate-900">
          Journeys {rows !== null && `(${rows.length})`}
        </h2>
        <label className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <span className="sr-only">Search journeys</span>
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search train or station"
            className="h-10 w-56 rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition focus:border-rail focus:ring-2 focus:ring-rail/10"
          />
        </label>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      {rows === null ? (
        <div className="mt-4 grid gap-2" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">No journeys match your search.</p>
      ) : (
        <div className="mt-4 w-full max-w-full overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                <th className="py-2 pr-3 font-medium">Train</th>
                <th className="py-2 pr-3 font-medium">From → To</th>
                <th className="py-2 pr-3 font-medium">Depart</th>
                <th className="py-2 pr-3 font-medium">Arrive</th>
                <th className="py-2 font-medium">Classes</th>
              </tr>
            </thead>
            <tbody>
              {pageRows.map((row, index) => (
                <tr key={`${row.trainId}-${index}`} className="border-b border-slate-50">
                  <td className="py-2.5 pr-3 font-medium text-slate-900">{row.trainLabel}</td>
                  <td className="py-2.5 pr-3 text-slate-600">
                    {row.from} → {row.to}
                  </td>
                  <td className="py-2.5 pr-3 tabular-nums text-slate-600">{row.departure}</td>
                  <td className="py-2.5 pr-3 tabular-nums text-slate-600">{row.arrival}</td>
                  <td className="py-2.5 text-slate-600">{row.classes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {rows !== null && filtered.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <p className="text-xs text-slate-400">
            Page {page} of {totalPages} · {filtered.length} journeys
          </p>
          <TablePagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
          />
        </div>
      )}
    </section>
  );
}
