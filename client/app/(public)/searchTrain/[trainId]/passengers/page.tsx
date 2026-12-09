import { Suspense } from "react";
import { PassengersClient } from "./PassengersClient";

function PassengersFallback() {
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
 * Passengers step of the booking flow:
 * /searchTrain/:trainId/passengers
 * The seats step links here with coach/seats/class/hold in the query and
 * the full selection in sessionStorage.
 */
export default async function PassengersPage({
  params,
}: {
  params: Promise<{ trainId: string }>;
}) {
  const { trainId } = await params;

  return (
    <Suspense fallback={<PassengersFallback />}>
      <PassengersClient trainId={trainId} />
    </Suspense>
  );
}
