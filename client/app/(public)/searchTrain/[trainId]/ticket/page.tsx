import { Suspense } from "react";
import { TicketClient } from "./TicketClient";

function TicketFallback() {
  return (
    <div className="min-h-full bg-paper pb-16" aria-busy="true">
      <div className="mx-auto w-full max-w-4xl px-5 pt-8 sm:px-8">
        <div className="mx-auto h-10 w-72 max-w-full animate-pulse rounded bg-slate-200" />
        <div className="mt-8 h-72 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}

/**
 * Ticket step of the booking flow: /searchTrain/:trainId/ticket
 * Reached from the SSLCommerz success callback redirect (bookingId in the
 * query); the booking is CONFIRMED by then. Unpaid bookings show a
 * payment-pending state linking back to the payment step.
 */
export default async function TicketPage({
  params,
}: {
  params: Promise<{ trainId: string }>;
}) {
  const { trainId } = await params;

  return (
    <Suspense fallback={<TicketFallback />}>
      <TicketClient trainId={trainId} />
    </Suspense>
  );
}
