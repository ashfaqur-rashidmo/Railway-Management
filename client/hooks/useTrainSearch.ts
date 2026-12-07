"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import type {
  SearchParams,
  SearchResponse,
  TrainResult,
} from "@/lib/train-search-types";

function today(): string {
  return new Date().toISOString().split("T")[0];
}

export const DEFAULT_SEARCH_PARAMS: SearchParams = {
  origin: "",
  destination: "",
  date: today(),
  class: "Any class",
  passengers: "1 passenger",
};

function readParams(searchParams: URLSearchParams | null): SearchParams {
  return {
    origin: searchParams?.get("origin") ?? "",
    destination: searchParams?.get("destination") ?? "",
    date: searchParams?.get("date") ?? today(),
    class: searchParams?.get("class") ?? "Any class",
    passengers: searchParams?.get("passengers") ?? "1 passenger",
  };
}

export function isValidSearch(params: SearchParams): boolean {
  return Boolean(params.origin && params.destination && params.date);
}

export function useTrainSearch() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState<SearchParams>(() => readParams(searchParams));
  const [results, setResults] = useState<TrainResult[]>([]);
  const [totalTrains, setTotalTrains] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const requestRef = useRef(0);

  const runSearch = useCallback(async (params: SearchParams) => {
    if (!isValidSearch(params)) return;

    const requestId = ++requestRef.current;
    setLoading(true);
    setError(null);
    setMessage(null);
    setHasSearched(true);

    try {
      const data: SearchResponse = await api.search.trains({
        origin: params.origin,
        destination: params.destination,
        date: params.date,
        class: params.class,
      });

      if (requestId !== requestRef.current) return;

      const nextResults = Array.isArray(data.results) ? data.results : [];
      setResults(nextResults);
      setTotalTrains(data.total ?? nextResults.length);
      setMessage(data.message ?? null);
    } catch (err) {
      if (requestId !== requestRef.current) return;
      setError(
        err instanceof Error ? err.message : "Search failed. Please try again.",
      );
      setResults([]);
      setTotalTrains(0);
    } finally {
      if (requestId === requestRef.current) setLoading(false);
    }
  }, []);

  const submitSearch = useCallback(
    (params: SearchParams) => {
      if (!isValidSearch(params)) return;

      const next: SearchParams = { ...params, date: params.date || today() };
      setSearch(next);

      const query = new URLSearchParams({
        origin: next.origin,
        destination: next.destination,
        date: next.date,
        class: next.class,
        passengers: next.passengers,
      });
      router.replace(`/searchTrain?${query.toString()}`, { scroll: false });
      void runSearch(next);
    },
    [router, runSearch],
  );

  // Run the search once on mount when the URL already contains a journey.
  useEffect(() => {
    const initial = readParams(searchParams);
    if (isValidSearch(initial)) {
      void runSearch(initial);
    }
    // The URL is only read on mount; later searches are triggered explicitly.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const changeDate = useCallback(
    (date: string) => {
      submitSearch({ ...search, date });
    },
    [search, submitSearch],
  );

  const refresh = useCallback(() => {
    void runSearch(search);
  }, [runSearch, search]);

  const reset = useCallback(() => {
    setSearch({ ...DEFAULT_SEARCH_PARAMS, date: today() });
    setResults([]);
    setTotalTrains(0);
    setError(null);
    setMessage(null);
    setHasSearched(false);
  }, []);

  return {
    search,
    setSearch,
    results,
    totalTrains,
    loading,
    error,
    message,
    hasSearched,
    isValid: isValidSearch(search),
    submitSearch,
    changeDate,
    refresh,
    reset,
  };
}
