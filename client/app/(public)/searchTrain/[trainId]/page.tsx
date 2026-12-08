import { Suspense } from "react";
import { TripDetailsClient } from "./TripDetailsClient";

function TripDetailsFallback() {
  return (
    <div className="min-h-full bg-paper pb-16" aria-busy="true">
      <div className="mx-auto w-full max-w-6xl px-5 pt-5 sm:px-8">
        <div className="h-6 w-56 animate-pulse rounded bg-slate-200" />
        <div className="mt-6 h-10 w-72 max-w-full animate-pulse rounded bg-slate-200" />
        <div className="mt-6 h-40 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}

/**
 * Trip-details (seat selection) page: /searchTrain/:trainId
 * The journey is identified by the train id; the original search
 * (origin, destination, date, class, passengers) travels in the query.
 */
export default async function TripDetailsPage({
  params,
}: {
  params: Promise<{ trainId: string }>;
}) {
  const { trainId } = await params;

  return (
    <Suspense fallback={<TripDetailsFallback />}>
      <TripDetailsClient trainId={trainId} />
    </Suspense>
  );
}
