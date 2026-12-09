"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
} from "lucide-react";
import { Container } from "@/components/ui/container";
import {
  BookingStepper,
  ContactForm,
  PassengerForm,
  TripSummary,
} from "@/components/trip";
import { useTripDetails } from "@/hooks/useTripDetails";
import { api } from "@/lib/api";
import {
  PASSENGER_SELECTION_KEY,
  createEmptyPassenger,
  hasContactErrors,
  hasPassengerErrors,
  normalizeBdMobile,
  validateContact,
  validatePassenger,
  type ContactDraft,
  type Gender,
  type PassengerDraft,
  type PassengerSelection,
} from "@/lib/passengers";
import {
  SEAT_HOLD_SECONDS,
  buildSeatsHref,
  parseSeatNumbers,
  readTripSelection,
  seatLabel,
  type TripSelection,
} from "@/lib/trip-details";

export function PassengersClient({ trainId }: { trainId: string }) {
  const searchParams = useSearchParams();

  const query = useMemo(
    () => ({
      origin: searchParams.get("origin"),
      destination: searchParams.get("destination"),
      date: searchParams.get("date"),
      class: searchParams.get("class"),
      passengers: searchParams.get("passengers"),
      coach: searchParams.get("coach"),
      seats: searchParams.get("seats"),
      hold: searchParams.get("hold"),
    }),
    [searchParams],
  );

  const { train, loading, notFound, error, retry } = useTripDetails(
    trainId,
    query,
  );

  // Seats/coach/class/hold come from the URL first (set by the seats step),
  // with the sessionStorage selection as a fallback.
  const [coachCode, setCoachCode] = useState(query.coach ?? "");
  const [seatNumbers, setSeatNumbers] = useState<number[]>(() =>
    parseSeatNumbers(query.seats),
  );
  const [classCode, setClassCode] = useState(query.class ?? "");
  const [storedSelection, setStoredSelection] =
    useState<TripSelection | null>(null);

  // One draft per seat label; the visible forms are derived from the seats.
  const [drafts, setDrafts] = useState<Record<string, PassengerDraft>>({});
  const [contact, setContact] = useState<ContactDraft>({
    mobile: "",
    email: "",
  });
  const [attempted, setAttempted] = useState(false);
  const [saved, setSaved] = useState(false);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [holdEndsAt, setHoldEndsAt] = useState<number | null>(() => {
    const hold = Number(query.hold);
    return Number.isFinite(hold) && hold > 0 ? hold : null;
  });
  const [holdSecondsRemaining, setHoldSecondsRemaining] = useState<
    number | null
  >(null);
  const [holdExpired, setHoldExpired] = useState(false);
  const hydratedFor = useRef<string | null>(null);

  // Hydrate once from sessionStorage: the seats-step selection (when the
  // URL did not carry it) and any previously saved passenger draft.
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled || hydratedFor.current === trainId) return;
      hydratedFor.current = trainId;

      const selection = readTripSelection(trainId);
      if (selection) {
        setStoredSelection(selection);
        setCoachCode((code) => code || selection.coachCode);
        setSeatNumbers((seats) =>
          seats.length > 0 ? seats : selection.seats,
        );
        setClassCode((code) => code || selection.classCode);
        setHoldEndsAt((endsAt) => endsAt ?? selection.holdExpiresAt);
      }

      try {
        const rawDraft = window.sessionStorage.getItem(
          PASSENGER_SELECTION_KEY,
        );
        if (rawDraft) {
          const draft = JSON.parse(rawDraft) as PassengerSelection;
          if (draft.trainId === trainId) {
            setDrafts(
              Object.fromEntries(
                draft.passengers.map((passenger) => [
                  passenger.seat,
                  {
                    seat: passenger.seat,
                    fullName: passenger.fullName,
                    age: String(passenger.age),
                    gender: passenger.gender,
                    nid: passenger.nid,
                  } satisfies PassengerDraft,
                ]),
              ),
            );
            setContact(draft.contact);
            if (draft.bookingId) {
              setBookingId(draft.bookingId);
              setSaved(true);
            }
          }
        }
      } catch {
        // Storage unavailable; the form simply starts empty.
      }

      // No expiry carried over (e.g. a saved draft): start a fresh hold.
      setHoldEndsAt((endsAt) =>
        endsAt && endsAt > Date.now()
          ? endsAt
          : Date.now() + SEAT_HOLD_SECONDS * 1000,
      );
    });
    return () => {
      cancelled = true;
    };
  }, [trainId]);

  // Count down the seat hold carried over from the seats step.
  useEffect(() => {
    if (holdEndsAt === null) return;
    const tick = () => {
      const remaining = Math.ceil((holdEndsAt - Date.now()) / 1000);
      if (remaining <= 0) {
        setHoldSecondsRemaining(null);
        setHoldExpired(true);
      } else {
        setHoldSecondsRemaining(remaining);
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [holdEndsAt]);

  const seatsHref = buildSeatsHref(trainId, {
    ...query,
    coach: coachCode || query.coach,
    seats: seatNumbers.length > 0 ? seatNumbers.join(",") : query.seats,
    hold: holdEndsAt ?? query.hold,
  });

  const selectedClass = train?.classes.find(
    (trainClass) => trainClass.code === classCode,
  );
  const fare = selectedClass?.fare ?? storedSelection?.fare ?? 0;
  const classNameLabel =
    selectedClass?.name ?? storedSelection?.className ?? "—";
  const seatLabels = seatNumbers.map((seat) => seatLabel(coachCode, seat));

  const passengers = useMemo(
    () =>
      seatLabels.map(
        (label) => drafts[label] ?? createEmptyPassenger(label),
      ),
    [drafts, seatLabels],
  );

  const passengerErrors = useMemo(
    () => passengers.map((passenger) => validatePassenger(passenger)),
    [passengers],
  );
  const contactErrors = useMemo(() => validateContact(contact), [contact]);

  const handleContactChange = useCallback((patch: Partial<ContactDraft>) => {
    setSaved(false);
    setSubmitError(null);
    setContact((current) => ({ ...current, ...patch }));
  }, []);

  // PassengerForm reports by index; translate it to the seat-label draft.
  const applyPassengerChange = useCallback(
    (index: number, patch: Partial<PassengerDraft>) => {
      const label = seatLabels[index];
      if (!label) return;
      setSaved(false);
      setSubmitError(null);
      setDrafts((current) => ({
        ...current,
        [label]: { ...(current[label] ?? createEmptyPassenger(label)), ...patch },
      }));
    },
    [seatLabels],
  );

  const focusFirstInvalid = useCallback(() => {
    const ids: string[] = [];
    passengers.forEach((passenger, index) => {
      const errors = validatePassenger(passenger);
      if (errors.fullName) ids.push(`passenger-${index}-fullName`);
      if (errors.age) ids.push(`passenger-${index}-age`);
      if (errors.gender) ids.push(`passenger-${index}-gender`);
      if (errors.nid) ids.push(`passenger-${index}-nid`);
    });
    if (contactErrors.mobile) ids.push("contact-mobile");
    if (contactErrors.email) ids.push("contact-email");

    const targetId = ids[0];
    if (!targetId) return;
    const element = document.getElementById(targetId);
    element?.scrollIntoView({ behavior: "smooth", block: "center" });
    element?.focus({ preventScroll: true });
  }, [passengers, contactErrors]);

  const handleContinue = async () => {
    if (holdExpired || submitting || !train) return;
    setAttempted(true);

    const hasErrors =
      passengerErrors.some((errors) => hasPassengerErrors(errors)) ||
      hasContactErrors(contactErrors);
    if (hasErrors) {
      focusFirstInvalid();
      return;
    }
    // Unchanged since the last successful save: don't create a duplicate.
    if (saved && bookingId) return;

    const cleanedPassengers = passengers.map((passenger) => ({
      seat: passenger.seat,
      fullName: passenger.fullName.trim().replace(/\s+/g, " "),
      age: Number(passenger.age),
      gender: passenger.gender as Gender,
      nid: passenger.nid.trim(),
    }));
    const cleanedContact = {
      mobile: normalizeBdMobile(contact.mobile),
      email: contact.email.trim(),
    };

    setSubmitting(true);
    setSubmitError(null);
    try {
      const created = await api.bookings.create({
        trainId,
        date: train.date,
        origin: train.origin,
        destination: train.destination,
        departureTime: train.departureTime,
        arrivalTime: train.arrivalTime,
        classCode: selectedClass?.code ?? classCode,
        coachCode,
        seats: seatLabels,
        passengers: cleanedPassengers,
        contact: cleanedContact,
      });

      const newBookingId = created.bookingId || created._id;
      if (!newBookingId) {
        throw new Error("Booking was saved but no booking ID was returned.");
      }

      const selection: PassengerSelection = {
        bookingId: newBookingId,
        trainId,
        coachCode,
        classCode: selectedClass?.code ?? classCode,
        seats: seatLabels,
        passengers: cleanedPassengers,
        contact: cleanedContact,
        total: fare * seatLabels.length,
      };

      try {
        window.sessionStorage.setItem(
          PASSENGER_SELECTION_KEY,
          JSON.stringify(selection),
        );
      } catch {
        // Storage can be unavailable (private mode); the booking still saved.
      }
      setBookingId(newBookingId);
      setSaved(true);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Could not save your booking. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-full bg-paper pb-16" aria-busy="true">
        <Container className="max-w-6xl pt-5">
          <div className="h-6 w-56 animate-pulse rounded bg-slate-200" />
          <div className="mt-6 h-10 w-72 max-w-full animate-pulse rounded bg-slate-200" />
          <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-5">
              <div className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white" />
              <div className="h-44 animate-pulse rounded-xl border border-slate-200 bg-white" />
              <div className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white" />
            </div>
            <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
          </div>
        </Container>
      </div>
    );
  }

  if (seatNumbers.length === 0) {
    return (
      <div className="min-h-full bg-paper pb-16">
        <Container className="max-w-6xl pt-4">
          <BookingStepper currentStep={1} />
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:mx-auto sm:max-w-lg">
            <AlertTriangle className="mx-auto mb-3 size-8 text-amber-500" />
            <h1 className="font-heading text-lg font-bold text-slate-900">
              No seats selected yet
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              Pick your seats first — then we will ask who is travelling on
              each one.
            </p>
            <Link
              href={buildSeatsHref(trainId, query)}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-rail px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rail-soft"
            >
              Choose seats
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </Container>
      </div>
    );
  }

  if (!train || notFound) {
    return (
      <div className="min-h-full bg-paper pb-16">
        <Container className="max-w-6xl pt-4">
          <BookingStepper currentStep={1} />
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
                href={seatsHref}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rail px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-rail-soft"
              >
                <ChevronLeft className="size-4" />
                Back to seats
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

  return (
    <div className="min-h-full bg-paper pb-16">
      <Container className="max-w-6xl pt-4">
        <BookingStepper currentStep={1} />

        <Link
          href={seatsHref}
          className="mt-5 inline-flex items-center gap-1 rounded text-sm font-semibold text-rail transition hover:text-rail-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail"
        >
          <ChevronLeft className="size-4" />
          Back to seats
        </Link>

        <header className="mt-3">
          <h1 className="font-heading text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Who’s travelling?
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Enter names exactly as they appear on each passenger’s ID.
            Checked at the station.
          </p>
        </header>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="min-w-0 space-y-5">
            <section
              aria-label="Booking as a guest"
              className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:px-5"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">
                  Booking as a guest
                </p>
                <p className="mt-0.5 text-xs leading-5 text-slate-500">
                  Log in to use saved travellers and find this booking later
                  in My bookings.
                </p>
              </div>
              <Link
                href="/signin"
                className="inline-flex shrink-0 items-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:border-rail hover:text-rail"
              >
                Log in
              </Link>
            </section>

            {passengers.map((passenger, index) => (
              <PassengerForm
                key={passenger.seat || index}
                passenger={passenger}
                index={index}
                errors={passengerErrors[index] ?? {}}
                showErrors={attempted}
                onChange={applyPassengerChange}
              />
            ))}

            <ContactForm
              contact={contact}
              errors={contactErrors}
              showErrors={attempted}
              onChange={handleContactChange}
            />

            {holdExpired && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
              >
                Your seat hold has expired.{" "}
                <Link href={seatsHref} className="font-semibold underline">
                  Pick your seats again
                </Link>{" "}
                to continue.
              </p>
            )}

            {saved && bookingId && !holdExpired && (
              <p
                role="status"
                className="flex items-start gap-2 rounded-lg bg-rail/10 px-4 py-3 text-sm font-medium text-rail-deep"
              >
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                <span>
                  Booking saved. Booking ID:{" "}
                  <span className="font-mono font-bold">{bookingId}</span>.
                  Payment is the next step.
                </span>
              </p>
            )}

            {submitError && !holdExpired && (
              <p
                role="alert"
                className="flex items-start gap-2 rounded-lg bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                Could not save your booking: {submitError}
              </p>
            )}

            <div className="flex items-center justify-between gap-3 pt-1">
              <Link
                href={seatsHref}
                className="rounded text-sm font-semibold text-slate-600 transition hover:text-rail focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail"
              >
                Back
              </Link>
              <button
                type="button"
                disabled={holdExpired || submitting}
                aria-busy={submitting || undefined}
                onClick={() => void handleContinue()}
                className={
                  holdExpired || submitting
                    ? "inline-flex cursor-not-allowed items-center gap-2 rounded-lg bg-slate-100 px-5 py-3 text-sm font-semibold text-slate-400"
                    : "inline-flex items-center gap-2 rounded-lg bg-rail px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-rail-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rail"
                }
              >
                {submitting ? "Saving booking…" : "Continue to payment"}
                <ArrowRight className="size-4" />
              </button>
            </div>
          </div>

          <TripSummary
            className="lg:sticky lg:top-24"
            train={train}
            classNameLabel={classNameLabel}
            coachCode={coachCode || "—"}
            seats={seatLabels}
            fare={fare}
            holdSecondsRemaining={holdSecondsRemaining}
            holdExpired={holdExpired}
          />
        </div>
      </Container>
    </div>
  );
}
