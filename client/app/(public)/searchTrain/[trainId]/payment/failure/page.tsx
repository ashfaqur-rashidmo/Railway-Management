import { Suspense } from "react";
import { FailureClient } from "./FailureClient";

function FailureFallback() {
  return (
    <div className="min-h-full bg-paper pb-16" aria-busy="true">
      <div className="mx-auto w-full max-w-4xl px-5 pt-8 sm:px-8">
        <div className="mx-auto h-10 w-72 max-w-full animate-pulse rounded bg-slate-200" />
        <div className="mx-auto mt-8 h-40 max-w-lg animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}

/**
 * Payment failure/cancelled page: /searchTrain/:trainId/payment/failure
 * The SSLCommerz fail/cancel callbacks redirect the browser here
 * (?bookingId=...&payment=failed|cancelled); the booking stays UNPAID.
 */
export default async function PaymentFailurePage({
  params,
}: {
  params: Promise<{ trainId: string }>;
}) {
  const { trainId } = await params;

  return (
    <Suspense fallback={<FailureFallback />}>
      <FailureClient trainId={trainId} />
    </Suspense>
  );
}
