import { Suspense } from "react";
import { PaymentClient } from "./PaymentClient";

function PaymentFallback() {
  return (
    <div className="min-h-full bg-paper pb-16" aria-busy="true">
      <div className="mx-auto w-full max-w-6xl px-5 pt-5 sm:px-8">
        <div className="h-6 w-56 animate-pulse rounded bg-slate-200" />
        <div className="mt-6 h-10 w-64 max-w-full animate-pulse rounded bg-slate-200" />
        <div className="mt-6 h-40 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}

/**
 * Payment step of the booking flow: /searchTrain/:trainId/payment
 * Reached automatically after the passengers step saves the booking
 * (status UNPAID); the bookingId travels in the query (with the saved
 * selection in sessionStorage as a fallback).
 */
export default async function PaymentPage({
  params,
}: {
  params: Promise<{ trainId: string }>;
}) {
  const { trainId } = await params;

  return (
    <Suspense fallback={<PaymentFallback />}>
      <PaymentClient trainId={trainId} />
    </Suspense>
  );
}
