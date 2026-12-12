"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { AddTrainForm } from "@/components/dashboard/AddTrainForm";
import { TablePagination } from "@/components/dashboard/TablePagination";
import { cn } from "@/lib/utils";

type TrainRow = {
  _id: string;
  code?: string;
  name?: string;
  active?: boolean;
  classes?: { code?: string }[];
  route?: { station?: string }[];
};

function asTrainList(data: unknown): TrainRow[] {
  if (Array.isArray(data)) return data as TrainRow[];
  const wrapped = data as { trains?: unknown };
  return Array.isArray(wrapped?.trains) ? (wrapped.trains as TrainRow[]) : [];
}

/**
 * Train list with search, active toggle and delete (admin), plus the
 * add-train form. Operators see the same list read-only.
 */
export function TrainsSection({
  canManage,
  showAddForm = false,
}: {
  canManage: boolean;
  showAddForm?: boolean;
}) {
  const [trains, setTrains] = useState<TrainRow[] | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(() => {
    api.trains
      .list()
      .then((data) => {
        setTrains(asTrainList(data));
        setError(null);
      })
      .catch((err: unknown) => {
        setTrains([]);
        setError(
          err instanceof Error ? err.message : "Could not load trains.",
        );
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    if (!trains) return [];
    const needle = query.trim().toLowerCase();
    if (!needle) return trains;
    return trains.filter((t) =>
      `${t.code ?? ""} ${t.name ?? ""}`.toLowerCase().includes(needle),
    );
  }, [trains, query]);

  const PAGE_SIZE = 10;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleToggleActive = async (train: TrainRow) => {
    setBusyId(train._id);
    try {
      await api.trains.update(train._id, { active: !train.active });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (train: TrainRow) => {
    if (!window.confirm(`Delete train ${train.name} (${train.code})?`)) return;
    setBusyId(train._id);
    try {
      await api.trains.delete(train._id);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="grid gap-6">
      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-bold text-slate-900">
            Trains {trains !== null && `(${trains.length})`}
          </h2>
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <span className="sr-only">Search trains</span>
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search code or name"
              className="h-10 w-56 rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none transition focus:border-rail focus:ring-2 focus:ring-rail/10"
            />
          </label>
        </div>

        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </p>
        )}

        {trains === null ? (
          <div className="mt-4 grid gap-2" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            No trains match. {canManage && "Add one below."}
          </p>
        ) : (
          <div className="mt-4 w-full max-w-full overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                  <th className="py-2 pr-3 font-medium">Code</th>
                  <th className="py-2 pr-3 font-medium">Name</th>
                  <th className="py-2 pr-3 font-medium">Route</th>
                  <th className="py-2 pr-3 font-medium">Classes</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  {canManage && <th className="py-2 text-right font-medium">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {pageRows.map((train) => (
                  <tr key={train._id} className="border-b border-slate-50">
                    <td className="py-2.5 pr-3 font-mono text-xs font-semibold text-slate-700">
                      {train.code ?? "—"}
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-slate-900">{train.name ?? "—"}</td>
                    <td className="py-2.5 pr-3 text-slate-500">
                      {train.route?.map((s) => s.station).filter(Boolean).join(" → ") || "—"}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-500">{train.classes?.length ?? 0}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                          train.active === false
                            ? "bg-slate-100 text-slate-500"
                            : "bg-emerald-50 text-rail",
                        )}
                      >
                        {train.active === false ? "Inactive" : "Active"}
                      </span>
                    </td>
                    {canManage && (
                      <td className="py-2.5">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            disabled={busyId === train._id}
                            onClick={() => void handleToggleActive(train)}
                            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:border-rail hover:text-rail disabled:opacity-50"
                          >
                            {train.active === false ? "Activate" : "Deactivate"}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === train._id}
                            aria-label={`Delete ${train.name ?? train.code}`}
                            onClick={() => void handleDelete(train)}
                            className="grid size-8 place-items-center rounded-md border border-slate-200 text-slate-500 transition hover:border-red-300 hover:text-red-600 disabled:opacity-50"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {trains !== null && filtered.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <p className="text-xs text-slate-400">
              Page {page} of {totalPages} · {filtered.length} trains
            </p>
            <TablePagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </div>
        )}
      </section>

      {showAddForm && <AddTrainForm onCreated={load} />}
    </div>
  );
}
