"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { SearchResponse, TrainResult } from "@/lib/train-search-types";

export type TripQuery = {
  origin?: string | null;
  destination?: string | null;
  date?: string | null;
  class?: string | null;
  passengers?: string | null;
};

type TripDetailsState = {
  train: TrainResult | null;
  loading: boolean;
  /** True once loading finished without finding this journey. */
  notFound: boolean;
  error: string | null;
  retry: () => void;
};

async function findJourney(
  trainId: string,
  query: TripQuery,
): Promise<TrainResult | null> {
  const attempts: Record<string, string>[] = [];

  if (query.origin && query.destination) {
    attempts.push({
      origin: query.origin,
      destination: query.destination,
      ...(query.date ? { date: query.date } : {}),
    });
  }
  // Direct links may arrive without the original search; the search API
  // still returns every train for a date.
  if (query.date) attempts.push({ date: query.date });
  attempts.push({});

  for (const params of attempts) {
    try {
      const data: SearchResponse = await api.search.trains(params);
      const match = (data.results ?? []).find((train) => train.id === trainId);
      if (match) return match;
    } catch {
      // Try the next, broader attempt before giving up.
    }
  }
  return null;
}

/** Loads the single journey behind a trip-details URL. */
export function useTripDetails(
  trainId: string,
  query: TripQuery,
): TripDetailsState {
  const [train, setTrain] = useState<TrainResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef(0);

  // The query values are read once per train id; the URL carries them in.
  const { origin, destination, date } = query;

  const applyResult = useCallback((match: TrainResult | null) => {
    setLoading(false);
    if (match) {
      setTrain(match);
      setNotFound(false);
      setError(null);
    } else {
      setTrain(null);
      setNotFound(true);
      setError(
        "We could not find this journey. It may have been searched for another date.",
      );
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const requestId = ++requestRef.current;
    findJourney(trainId, { origin, destination, date }).then((match) => {
      if (!cancelled && requestId === requestRef.current) applyResult(match);
    });
    return () => {
      cancelled = true;
    };
  }, [trainId, origin, destination, date, applyResult]);

  const retry = useCallback(() => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    const requestId = ++requestRef.current;
    findJourney(trainId, { origin, destination, date }).then((match) => {
      if (requestId === requestRef.current) applyResult(match);
    });
  }, [trainId, origin, destination, date, applyResult]);

  return { train, loading, notFound, error, retry };
}
