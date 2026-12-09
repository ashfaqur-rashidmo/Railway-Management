"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, ChevronLeft, Search } from "lucide-react";
import { Container } from "@/components/ui/container";
import {
  BookingStepper,
  BookingSummary,
  ClassPicker,
  CoachPicker,
  JourneySummary,
  SeatMap,
} from "@/components/trip";
import { useTripDetails } from "@/hooks/useTripDetails";
import { formatJourneyDate } from "@/lib/format";
import {
  MAX_PASSENGERS,
  SEAT_HOLD_SECONDS,
  TRIP_SELECTION_KEY,
  buildCoaches,
  buildPassengersHref,
  buildResultsHref,
  clampPassengers,
  firstAvailableClassCode,
  parsePassengerCount,
  parseSeatNumbers,
  type TripSelection,
} from "@/lib/trip-details";

function seatWord(count: number): string {
  return count === 1 ? "seat" : "seats";
}

export function TripDetailsClient({ trainId }: { trainId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const query = useMemo(
    () => ({
      origin: searchParams.get("origin"),
      destination: searchParams.get("destination"),
      date: searchParams.get("date"),
      class: searchParams.get("class"),
      passengers: searchParams.get("passengers"),
    }),
    [searchParams],
  );

  const { train, loading, notFound, error, retry } = useTripDetails(
    trainId,
    query,
  );

  const [selectedClassCode, setSelectedClassCode] = useState("");
  const [selectedCoachCode, setSelectedCoachCode] = useState("");
  const [selectedSeats, setSelectedSeats] = useState<number[]>([]);
  const [passengerCount, setPassengerCount] = useState(() => {
    // Returning from the passengers step: the preset seats set the count.
    const presetSeats = parseSeatNumbers(searchParams.get("seats"));
    return presetSeats.length > 0
      ? clampPassengers(presetSeats.length)
      : parsePassengerCount(query.passengers);
  });
  const [holdEndsAt, setHoldEndsAt] = useState<number | null>(null);
  const [holdSecondsRemaining, setHoldSecondsRemaining] = useState<
    number | null
  >(null);
  const [saved, setSaved] = useState(false);
  const initialisedFor = useRef<string | null>(null);

  // Pick the class from the search results (or the first with seats) once
  // this journey loads.
  useEffect(() => {
    if (!train) return;
    const key = `${train.id}-${train.date}`;
    if (initialisedFor.current === key) return;
    initialisedFor.current = key;
    setSelectedClassCode(firstAvailableClassCode(train, query.class));

    // Returning from the passengers step preselects the earlier picks.
    const presetSeats = parseSeatNumbers(searchParams.get("seats"));
    const presetHold = Number(searchParams.get("hold"));
    const presetHoldEndsAt =
      Number.isFinite(presetHold) && presetHold > Date.now()
        ? presetHold
        : null;
    setSelectedCoachCode(searchParams.get("coach") ?? "");
    setSelectedSeats(presetSeats);
    setHoldEndsAt(presetHoldEndsAt);
    setHoldSecondsRemaining(null);
    setSaved(false);
    // query.class is part of the URL this page was opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [train]);

  const selectedClass = train?.classes.find(
    (trainClass) => trainClass.code === selectedClassCode,
  );

  const coaches = useMemo(
    () =>
      train && selectedClass
        ? buildCoaches(train.id, selectedClass)
        : [],
    [train, selectedClass],
  );

  const selectedCoach =
    coaches.find((coach) => coach.code === selectedCoachCode) ??
    coaches.find((coach) => coach.freeSeats > 0) ??
    coaches[0];

  // Count down the seat hold; release the picks when it runs out.
  useEffect(() => {
    if (holdEndsAt === null) return;
    const tick = () => {
      const remaining = Math.ceil((holdEndsAt - Date.now()) / 1000);
      if (remaining <= 0) {
        setHoldSecondsRemaining(null);
        setHoldEndsAt(null);
        setSelectedSeats([]);
        setSaved(false);
      } else {
        setHoldSecondsRemaining(remaining);
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [holdEndsAt]);

  const clearSelection = useCallback(() => {
    setSelectedSeats([]);
    setHoldEndsAt(null);
    setHoldSecondsRemaining(null);
    setSaved(false);
  }, []);

  const handleSelectClass = useCallback(
    (code: string) => {
      setSelectedClassCode(code);
      setSelectedCoachCode("");
      clearSelection();
    },
    [clearSelection],
  );

  const handleSelectCoach = useCallback(
    (code: string) => {
      setSelectedCoachCode(code);
      clearSelection();
    },
    [clearSelection],
  );

  const handlePassengerCountChange = useCallback(
    (count: number) => {
      const next = clampPassengers(count);
      setPassengerCount(next);
      setSaved(false);
      // Fewer passengers than picked seats: drop the extra picks.
      setSelectedSeats((current) =>
        current.length > next ? current.slice(0, next) : current,
      );
    },
    [],
  );

  const handleToggleSeat = useCallback(
    (seatNumber: number) => {
      setSaved(false);
      setSelectedSeats((current) => {
        if (current.includes(seatNumber)) {
          const next = current.filter((seat) => seat !== seatNumber);
          if (next.length === 0) {
            setHoldEndsAt(null);
            setHoldSecondsRemaining(null);
          }
          return next;
        }
        if (current.length >= MAX_PASSENGERS) return current;

        const next = [...current, seatNumber].sort((a, b) => a - b);
        // Seats follow passengers: picking beyond the passenger count
        // adds a passenger, up to the booking limit.
        setPassengerCount((count) =>
          next.length > count ? clampPassengers(next.length) : count,
        );
        setHoldEndsAt((endsAt) =>
          endsAt ?? Date.now() + SEAT_HOLD_SECONDS * 1000,
        );
        return next;
      });
    },
    [],
  );

  const backHref = buildResultsHref(query);

  if (loading) {
    return (
      <div className="min-h-full bg-paper pb-16" aria-busy="true">
        <Container className="max-w-6xl pt-5">
          <div className="h-6 w-56 animate-pulse rounded bg-slate-200" />
          <div className="mt-6 h-10 w-72 max-w-full animate-pulse rounded bg-slate-200" />
          <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-5">
              <div className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white" />
              <div className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white" />
              <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
            </div>
            <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
          </div>
        </Container>
      </div>
    );
  }

  if (!train || notFound) {
    return (
      <div className="min-h-full bg-paper pb-16">
        <Container className="max-w-6xl pt-5">
          <BookingStepper />
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:mx-auto sm:max-w-lg">
            <AlertTriangle className="mx-auto mb-3 size-8 text-amber-500" />
            <h1 className="font-heading text-lg font-bold text-slate-900">
              Journey not found
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              {error ??
                "This trip is no longer available. Search again to see current trains and fares."}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <Link
                href={backHref}
                className="inline-flex items-center gap-2 rounded-lg bg-rail px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rail-soft"
              >
                <Search className="size-4" />
                Back to results
              </Link>
              <button
                type="button"
                onClick={retry}
                className="inline-flex items-center rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-rail hover:text-rail"
              >
                Try again
              </button>
            </div>
          </div>
        </Container>
      </div>
    );
  }

  const canContinue =
    Boolean(selectedClass) &&
    (selectedClass?.availableSeats ?? 0) > 0 &&
    selectedSeats.length > 0 &&
    selectedSeats.length === passengerCount;

  const continueHint = !selectedClass
    ? "Choose a class to continue."
    : selectedClass.availableSeats <= 0
      ? "This class is sold out. Choose another class."
      : selectedSeats.length === 0
        ? `Pick ${passengerCount} ${seatWord(passengerCount)} to continue.`
        : selectedSeats.length < passengerCount
          ? `Pick ${passengerCount - selectedSeats.length} more ${seatWord(passengerCount - selectedSeats.length)}.`
          : undefined;

  const handleContinue = () => {
    if (!canContinue || !selectedClass || !selectedCoach) return;
    const selection: TripSelection = {
      trainId: train.id,
      trainName: train.trainName,
      trainNumber: train.trainNumber,
      date: train.date,
      origin: train.origin,
      destination: train.destination,
      departureTime: train.departureTime,
      arrivalTime: train.arrivalTime,
      classCode: selectedClass.code,
      className: selectedClass.name,
      fare: selectedClass.fare,
      coachCode: selectedCoach.code,
      seats: selectedSeats,
      passengers: passengerCount,
      total: selectedClass.fare * selectedSeats.length,
      holdExpiresAt: holdEndsAt,
    };
    try {
      window.sessionStorage.setItem(
        TRIP_SELECTION_KEY,
        JSON.stringify(selection),
      );
      window.sessionStorage.setItem(
        "selectedTrain",
        JSON.stringify({ ...train, selectedClass }),
      );
    } catch {
      // Storage can be unavailable (private mode); the flow still continues.
    }
    router.push(buildPassengersHref(selection));
  };

  return (
    <div className="min-h-full bg-paper pb-16">
      <Container className="max-w-6xl pt-4">
        <BookingStepper />

        <Link
          href={backHref}
          className="mt-5 inline-flex items-center gap-1 rounded text-sm font-semibold text-rail transition hover:text-rail-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail"
        >
          <ChevronLeft className="size-4" />
          Back to results
        </Link>

        <header className="mt-3">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {train.trainName}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Train #{train.trainNumber} · {formatJourneyDate(train.date)}
          </p>
        </header>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-7">
            <JourneySummary train={train} />

            <ClassPicker
              classes={train.classes}
              selectedCode={selectedClass?.code ?? ""}
              onSelect={handleSelectClass}
            />

            {coaches.length > 0 && (
              <CoachPicker
                coaches={coaches}
                selectedCode={selectedCoach?.code ?? ""}
                onSelect={handleSelectCoach}
              />
            )}

            {selectedClass && selectedCoach ? (
              <SeatMap
                coach={selectedCoach}
                classNameLabel={selectedClass.name}
                selectedSeats={selectedSeats}
                onToggleSeat={handleToggleSeat}
              />
            ) : (
              <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
                Choose a class to see its coaches and seats.
              </p>
            )}
          </div>

          <BookingSummary
            className="lg:sticky lg:top-24"
            trainClass={selectedClass}
            coach={selectedCoach}
            selectedSeats={selectedSeats}
            passengerCount={passengerCount}
            onPassengerCountChange={handlePassengerCountChange}
            holdSecondsRemaining={holdSecondsRemaining}
            canContinue={canContinue}
            continueHint={continueHint}
            onContinue={handleContinue}
            saved={saved}
          />
        </div>
      </Container>
    </div>
  );
}
