import { Suspense } from "react";
import { SuccessClient } from "./SuccessClient";

function SuccessFallback() {
  return (
    <div className="min-h-full bg-paper pb-16" aria-busy="true">
      <div className="mx-auto w-full max-w-4xl px-5 pt-10 text-center sm:px-8">
        <div className="mx-auto h-14 w-14 animate-pulse rounded-full bg-slate-200" />
        <div className="mx-auto mt-4 h-8 w-72 max-w-full animate-pulse rounded bg-slate-200" />
      </div>
    </div>
  );
}

/**
 * Payment success landing page: /payment/success?bookingId=...
 * The Express server's /payment/success callback (gateway POST) confirms
 * the booking in the database, then redirects the browser here; this page
 * verifies the CONFIRMED status and forwards to the ticket page.
 */
export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<SuccessFallback />}>
      <SuccessClient />
    </Suspense>
  );
}
