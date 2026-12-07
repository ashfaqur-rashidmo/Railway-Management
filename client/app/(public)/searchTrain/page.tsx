import { Suspense } from "react";
import { SearchTrainClient } from "./SearchTrainClient";

function SearchFallback() {
  return (
    <div className="min-h-full bg-paper">
      <div className="bg-rail-deep py-16">
        <div className="mx-auto w-full max-w-4xl px-5 text-center">
          <div className="mx-auto h-8 w-52 animate-pulse rounded bg-white/20" />
          <div className="mx-auto mt-4 h-4 w-80 max-w-full animate-pulse rounded bg-white/10" />
        </div>
      </div>
      <div className="mx-auto w-full max-w-6xl px-5 py-8">
        <div className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}

export default function SearchTrainPage() {
  return (
    <Suspense fallback={<SearchFallback />}>
      <SearchTrainClient />
    </Suspense>
  );
}
