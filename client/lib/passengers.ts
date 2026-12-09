/**
 * Passenger-details domain helpers for step 2 of the booking flow.
 *
 * Validation lives here (pure, reusable by the payment step later) and the
 * components only render fields + error text.
 */

export const GENDERS = ["Female", "Male", "Other"] as const;
export type Gender = (typeof GENDERS)[number];

export type PassengerDraft = {
  /** Seat this traveller is assigned to, e.g. "CHA-23". */
  seat: string;
  fullName: string;
  /** Kept as text while typing; parsed to a number on submit. */
  age: string;
  gender: Gender | "";
  nid: string;
};

export type ContactDraft = {
  /** Mobile without +880, e.g. "1712345678" or "01712345678". */
  mobile: string;
  email: string;
};

export type PassengerErrors = Partial<
  Record<"fullName" | "age" | "gender" | "nid", string>
>;

export type ContactErrors = Partial<Record<"mobile" | "email", string>>;

/** sessionStorage key for the completed passengers step. */
export const PASSENGER_SELECTION_KEY = "passengerSelection";

export type PassengerSelection = {
  /** Set once the booking has been saved to the database (POST /bookings). */
  bookingId?: string;
  trainId: string;
  coachCode: string;
  classCode: string;
  seats: string[];
  passengers: {
    seat: string;
    fullName: string;
    age: number;
    gender: Gender;
    nid: string;
  }[];
  contact: { mobile: string; email: string };
  total: number;
};

export function createEmptyPassenger(seat: string): PassengerDraft {
  return { seat, fullName: "", age: "", gender: "", nid: "" };
}

export function createEmptyPassengers(seatLabels: string[]): PassengerDraft[] {
  return seatLabels.map((seat) => createEmptyPassenger(seat));
}

/** Full name as on ID: first + last name, e.g. "Arif Hossain". */
export function validateFullName(value: string): string | undefined {
  const name = value.trim().replace(/\s+/g, " ");
  if (!name) return "Enter the full name as on the ID.";
  const words = name.split(" ");
  const looksFull =
    words.length >= 2 && words.every((word) => word.length >= 2);
  if (!looksFull) {
    return "Use the full name as on the ID, for example Arif Hossain.";
  }
  return undefined;
}

export function validateAge(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return "Enter the age.";
  if (!/^\d+$/.test(trimmed)) return "Age must be a whole number.";
  const age = Number(trimmed);
  if (age < 1 || age > 120) return "Enter an age between 1 and 120.";
  return undefined;
}

export function validateGender(value: string): string | undefined {
  return (GENDERS as readonly string[]).includes(value)
    ? undefined
    : "Select a gender.";
}

/**
 * NID / birth-registration number is optional (children under 12 may not
 * have one), but when entered it must be a plausible number: digits only,
 * 10, 13 or 17 characters (BD NID lengths).
 */
export function validateNid(value: string): string | undefined {
  const nid = value.trim();
  if (!nid) return undefined;
  if (!/^\d+$/.test(nid)) return "NID must contain digits only.";
  if (![10, 13, 17].includes(nid.length)) {
    return "Enter the 10, 13 or 17 digit NID number.";
  }
  return undefined;
}

export function validatePassenger(
  passenger: PassengerDraft,
): PassengerErrors {
  const errors: PassengerErrors = {
    fullName: validateFullName(passenger.fullName),
    age: validateAge(passenger.age),
    gender: validateGender(passenger.gender),
    nid: validateNid(passenger.nid),
  };
  return errors;
}

export function hasPassengerErrors(errors: PassengerErrors): boolean {
  return Object.values(errors).some(Boolean);
}

/** Digits only, with country/leading zero handled: "01712-345 678" -> "1712345678". */
export function normalizeBdMobile(value: string): string {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("880")) digits = digits.slice(3);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

export function isValidBdMobile(value: string): boolean {
  return /^1[3-9]\d{8}$/.test(normalizeBdMobile(value));
}

export function validateMobile(value: string): string | undefined {
  if (!value.trim()) return "Enter your mobile number.";
  if (!isValidBdMobile(value)) {
    return "Enter a valid mobile number, e.g. 1712 345678.";
  }
  return undefined;
}

export function validateEmail(value: string): string | undefined {
  const email = value.trim();
  if (!email) return "Enter your email for the ticket.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return "Enter a valid email address.";
  }
  return undefined;
}

export function validateContact(contact: ContactDraft): ContactErrors {
  return {
    mobile: validateMobile(contact.mobile),
    email: validateEmail(contact.email),
  };
}

export function hasContactErrors(errors: ContactErrors): boolean {
  return Object.values(errors).some(Boolean);
}
