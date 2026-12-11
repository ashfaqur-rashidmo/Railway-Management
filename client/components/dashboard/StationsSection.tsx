"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { MapPin, Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

type StationRow = {
  _id: string;
  code?: string;
  name?: string;
  active?: boolean;
};

function asStationList(data: unknown): StationRow[] {
  if (Array.isArray(data)) return data as StationRow[];
  const wrapped = data as { stations?: unknown };
  return Array.isArray(wrapped?.stations) ? (wrapped.stations as StationRow[]) : [];
}

/** Admin station management: list, add, activate/deactivate, delete. */
export function StationsSection() {
  const [stations, setStations] = useState<StationRow[] | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const load = useCallback(() => {
    api.stations
      .list()
      .then((data) => {
        setStations(asStationList(data));
        setError(null);
      })
      .catch((err: unknown) => {
        setStations([]);
        setError(err instanceof Error ? err.message : "Could not load stations.");
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault();
    setAdding(true);
    setError(null);
    try {
      await api.stations.create({ code: code.trim().toUpperCase(), name: name.trim() });
      setCode("");
      setName("");
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add the station.");
    } finally {
      setAdding(false);
    }
  };

  const handleToggle = async (station: StationRow) => {
    setBusyId(station._id);
    try {
      await api.stations.update(station._id, { active: station.active === false ? true : false });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (station: StationRow) => {
    if (!window.confirm(`Delete station ${station.name} (${station.code})?`)) return;
    setBusyId(station._id);
    try {
      await api.stations.delete(station._id);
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
        <h2 className="font-heading text-lg font-bold text-slate-900">
          Stations {stations !== null && `(${stations.length})`}
        </h2>

        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </p>
        )}

        {stations === null ? (
          <div className="mt-4 grid gap-2" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-12 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : stations.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">No stations yet. Add the first one below.</p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {stations.map((station) => (
              <li key={station._id} className="flex items-center gap-3 py-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-rail">
                  <MapPin className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {station.name}
                  </p>
                  <p className="font-mono text-xs text-slate-400">{station.code}</p>
                </div>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                    station.active === false
                      ? "bg-slate-100 text-slate-500"
                      : "bg-emerald-50 text-rail",
                  )}
                >
                  {station.active === false ? "Inactive" : "Active"}
                </span>
                <button
                  type="button"
                  disabled={busyId === station._id}
                  onClick={() => void handleToggle(station)}
                  className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:border-rail hover:text-rail disabled:opacity-50"
                >
                  {station.active === false ? "Activate" : "Deactivate"}
                </button>
                <button
                  type="button"
                  disabled={busyId === station._id}
                  aria-label={`Delete ${station.name ?? station.code}`}
                  onClick={() => void handleDelete(station)}
                  className="grid size-8 place-items-center rounded-md border border-slate-200 text-slate-500 transition hover:border-red-300 hover:text-red-600 disabled:opacity-50"
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="font-heading text-base font-bold text-slate-900">Add a station</h2>
        <form onSubmit={(e) => void handleAdd(e)} className="mt-4 grid gap-3 sm:grid-cols-[160px_minmax(0,1fr)_auto]">
          <div>
            <label htmlFor="station-code" className="text-xs font-medium text-slate-600">Code</label>
            <input
              id="station-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. DHK"
              required
              className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-rail focus:ring-2 focus:ring-rail/10"
            />
          </div>
          <div>
            <label htmlFor="station-name" className="text-xs font-medium text-slate-600">Name</label>
            <input
              id="station-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Dhaka (Kamalapur)"
              required
              className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none transition focus:border-rail focus:ring-2 focus:ring-rail/10"
            />
          </div>
          <button
            type="submit"
            disabled={adding}
            className="inline-flex h-11 items-center justify-center gap-1.5 self-end rounded-lg bg-rail px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-rail-soft disabled:opacity-60"
          >
            <Plus className="size-4" />
            {adding ? "Adding…" : "Add station"}
          </button>
        </form>
      </section>
    </div>
  );
}
