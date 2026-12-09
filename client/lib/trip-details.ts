import type {
  TrainClassAvailability,
  TrainResult,
} from "@/lib/train-search-types";

/**
 * Trip-details domain helpers.
 *
 * The search API reports availability per class (capacity / availableSeats),
 * not per coach or seat, so coaches and their seat maps are derived here
 * deterministically from those numbers. The same train + class always
 * produces the same coaches and seats, which keeps the UI stable between
 * renders and makes the logic easy to swap for real coach data later.
 */

export const MAX_PASSENGERS = 4;
/** How long picked seats are held while the traveller continues. */
export const SEAT_HOLD_SECONDS = 10 * 60;

export type SeatStatus = "available" | "booked" | "held" | "ladies";

export type CoachSeat = {
  number: number;
  /** Window seats sit against the coach wall, aisle seats face the aisle. */
  position: "window" | "aisle";
  status: SeatStatus;
};

export type Coach = {
  code: string;
  seatCount: number;
  freeSeats: number;
  seats: CoachSeat[];
};

/** Seats per bay in the 2 + 2 layout: window, aisle | aisle, window. */
const SEATS_PER_BAY = 4;
const TARGET_COACH_SIZE = 52;

const COACH_CODES = [
  "CHA",
  "CHHA",
  "JA",
  "KA",
  "KHA",
  "GA",
  "GHA",
  "UMA",
  "HA",
  "HHA",
] as const;

export function clampPassengers(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(MAX_PASSENGERS, Math.max(1, Math.floor(value)));
}

/** Accepts "2 passengers", "2" or a plain number from the search form/URL. */
export function parsePassengerCount(value: string | number | null | undefined): number {
  if (typeof value === "number") return clampPassengers(value);
  const parsed = Number.parseInt(String(value ?? ""), 10);
  return clampPassengers(Number.isNaN(parsed) ? 1 : parsed);
}

export function firstAvailableClassCode(
  train: TrainResult,
  preferredCode?: string | null,
): string {
  const preferred = train.classes.find(
    (trainClass) =>
      trainClass.code === preferredCode && trainClass.availableSeats > 0,
  );
  if (preferred) return preferred.code;

  const firstAvailable = train.classes.find(
    (trainClass) => trainClass.availableSeats > 0,
  );
  return firstAvailable?.code ?? train.classes[0]?.code ?? "";
}

/** Link from a search result to its trip-details (seat selection) page. */
export function buildTripHref(
  train: TrainResult,
  classCode: string,
  passengers: number,
): string {
  const query = new URLSearchParams({
    date: train.date,
    origin: train.origin,
    destination: train.destination,
    class: classCode,
    passengers: String(clampPassengers(passengers)),
  });
  return `/searchTrain/${encodeURIComponent(train.id)}?${query.toString()}`;
}

/** Back-link that restores the search the traveller came from. */
export function buildResultsHref(params: {
  origin?: string | null;
  destination?: string | null;
  date?: string | null;
  class?: string | null;
  passengers?: string | number | null;
}): string {
  const query = new URLSearchParams();
  if (params.origin) query.set("origin", params.origin);
  if (params.destination) query.set("destination", params.destination);
  if (params.date) query.set("date", params.date);
  if (params.class) query.set("class", params.class);
  query.set("passengers", `${parsePassengerCount(params.passengers)} passengers`);

  const suffix = query.toString();
  return suffix ? `/searchTrain?${suffix}` : "/searchTrain";
}

/** Deterministic PRNG so a coach layout never shuffles between renders. */
function createRng(seedText: string) {
  let state = 2166136261;
  for (const char of seedText) {
    state ^= char.codePointAt(0) ?? 0;
    state = Math.imul(state, 16777619);
  }
  return () => {
    state = Math.imul(state ^ (state >>> 15), state | 1);
    state ^= state + Math.imul(state ^ (state >>> 7), state | 61);
    return ((state ^ (state >>> 14)) >>> 0) / 4294967296;
  };
}

function seatPosition(seatNumber: number): CoachSeat["position"] {
  const positionInBay = (seatNumber - 1) % SEATS_PER_BAY;
  return positionInBay === 0 || positionInBay === SEATS_PER_BAY - 1
    ? "window"
    : "aisle";
}

function buildCoachSeats(
  seed: string,
  seatCount: number,
  freeSeats: number,
): CoachSeat[] {
  if (seatCount <= 0) return [];

  const unavailable = Math.max(0, seatCount - freeSeats);
  // A few unavailable seats are held by someone else or ladies-only (as in
  // the seat-map legend); the rest are simply booked.
  const heldCount = Math.min(unavailable, Math.round(seatCount * 0.08));
  const ladiesCount = Math.min(
    Math.max(0, unavailable - heldCount),
    Math.round(seatCount * 0.06),
  );
  const bookedCount = unavailable - heldCount - ladiesCount;

  const rng = createRng(seed);
  const order = Array.from({ length: seatCount }, (_, index) => index);
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }

  const statusBySeat = new Map<number, SeatStatus>();
  const assign = (count: number, status: SeatStatus, offset: number) => {
    for (let k = 0; k < count; k += 1) {
      const seatIndex = order[offset + k];
      if (seatIndex !== undefined) statusBySeat.set(seatIndex + 1, status);
    }
  };
  assign(bookedCount, "booked", 0);
  assign(heldCount, "held", bookedCount);
  assign(ladiesCount, "ladies", bookedCount + heldCount);

  return Array.from({ length: seatCount }, (_, index) => {
    const number = index + 1;
    return {
      number,
      position: seatPosition(number),
      status: statusBySeat.get(number) ?? "available",
    };
  });
}

/**
 * Split a class into coaches of roughly TARGET_COACH_SIZE seats and spread
 * the class's available seats across them in proportion to coach size, so
 * the coach picker's free counts always add up to the class total.
 */
export function buildCoaches(
  trainId: string,
  trainClass: TrainClassAvailability,
): Coach[] {
  const capacity = Math.max(0, trainClass.capacity);
  const available = Math.max(0, Math.min(capacity, trainClass.availableSeats));

  if (capacity === 0) {
    return [{ code: COACH_CODES[0], seatCount: 0, freeSeats: 0, seats: [] }];
  }

  const coachCount = Math.max(1, Math.ceil(capacity / TARGET_COACH_SIZE));
  const baseSize = Math.floor(capacity / coachCount);
  const largerCoaches = capacity % coachCount;

  const sizes = Array.from({ length: coachCount }, (_, index) =>
    index < largerCoaches ? baseSize + 1 : baseSize,
  );

  const freeSeats = sizes.map((size) =>
    Math.floor((available * size) / capacity),
  );
  let leftover = available - freeSeats.reduce((sum, count) => sum + count, 0);
  for (let index = 0; leftover > 0; index = (index + 1) % coachCount) {
    if (freeSeats[index] < sizes[index]) {
      freeSeats[index] += 1;
      leftover -= 1;
    }
  }

  return sizes.map((seatCount, index) => {
    const code =
      COACH_CODES[index] ?? `C${index + 1}`;
    return {
      code,
      seatCount,
      freeSeats: freeSeats[index],
      seats: buildCoachSeats(
        `${trainId}|${trainClass.code}|${code}`,
        seatCount,
        freeSeats[index],
      ),
    };
  });
}

/** "CHA-23" style label shown in the booking summary. */
export function seatLabel(coachCode: string, seatNumber: number): string {
  return `${coachCode}-${seatNumber}`;
}

/** Everything picked on the seats step, handed to the passengers step. */
export type TripSelection = {
  trainId: string;
  trainName: string;
  trainNumber: string;
  date: string;
  origin: string;
  destination: string;
  departureTime: string;
  arrivalTime: string;
  classCode: string;
  className: string;
  fare: number;
  coachCode: string;
  /** Seat numbers in the coach, e.g. [23, 24]. */
  seats: number[];
  passengers: number;
  total: number;
  /** Epoch ms when the seat hold expires; null when no hold is running. */
  holdExpiresAt: number | null;
};

export const TRIP_SELECTION_KEY = "tripSelection";

export type TripQueryParams = {
  origin?: string | null;
  destination?: string | null;
  date?: string | null;
  class?: string | null;
  passengers?: string | number | null;
};

function tripQuery(params: TripQueryParams): URLSearchParams {
  const query = new URLSearchParams();
  if (params.origin) query.set("origin", params.origin);
  if (params.destination) query.set("destination", params.destination);
  if (params.date) query.set("date", params.date);
  if (params.class) query.set("class", params.class);
  query.set("passengers", String(parsePassengerCount(params.passengers)));
  return query;
}

/**
 * Link from the seats step to the passengers step. The picked coach/seats
 * and hold expiry travel in the URL so the next step works even without
 * sessionStorage (and matches the server-rendered first paint).
 */
export function buildPassengersHref(
  selection: TripSelection,
): string {
  const query = tripQuery({
    origin: selection.origin,
    destination: selection.destination,
    date: selection.date,
    class: selection.classCode,
    passengers: selection.passengers,
  });
  query.set("coach", selection.coachCode);
  query.set("seats", selection.seats.join(","));
  if (selection.holdExpiresAt) {
    query.set("hold", String(selection.holdExpiresAt));
  }
  return `/searchTrain/${encodeURIComponent(selection.trainId)}/passengers?${query.toString()}`;
}

/**
 * Link from the passengers step to the payment step, once the booking is
 * saved. The bookingId identifies the saved booking; the search/seat query
 * is carried along for the "back" links.
 */
export function buildPaymentHref(
  trainId: string,
  bookingId: string,
  params: TripQueryParams & {
    coach?: string | null;
    seats?: string | null;
    hold?: string | number | null;
  },
): string {
  const query = tripQuery(params);
  query.set("bookingId", bookingId);
  if (params.coach) query.set("coach", params.coach);
  if (params.seats) query.set("seats", params.seats);
  if (params.hold) query.set("hold", String(params.hold));
  return `/searchTrain/${encodeURIComponent(trainId)}/payment?${query.toString()}`;
}

/** Link back from the passengers step to the seats (trip-details) step. */
export function buildSeatsHref(
  trainId: string,
  params: TripQueryParams & {
    coach?: string | null;
    seats?: string | null;
    hold?: string | number | null;
  },
): string {
  const query = tripQuery(params);
  if (params.coach) query.set("coach", params.coach);
  if (params.seats) query.set("seats", params.seats);
  if (params.hold) query.set("hold", String(params.hold));
  return `/searchTrain/${encodeURIComponent(trainId)}?${query.toString()}`;
}

/** "23,24" -> [23, 24]; invalid entries are dropped, capped at the booking limit. */
export function parseSeatNumbers(value: string | null | undefined): number[] {
  if (!value) return [];
  return value
    .split(",")
    .map((part) => Number.parseInt(part.trim(), 10))
    .filter((seat) => Number.isFinite(seat) && seat > 0)
    .sort((a, b) => a - b)
    .slice(0, MAX_PASSENGERS);
}

/** Reads the seats-step selection saved in sessionStorage, if still valid. */
export function readTripSelection(trainId: string): TripSelection | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(TRIP_SELECTION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TripSelection;
    if (
      parsed.trainId !== trainId ||
      !Array.isArray(parsed.seats) ||
      parsed.seats.length === 0 ||
      !parsed.coachCode
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
