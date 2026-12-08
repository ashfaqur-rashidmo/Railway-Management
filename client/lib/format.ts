/** Shared display formatting for fares and journey dates. */

export function formatBdt(amount: number): string {
  return `৳${amount.toLocaleString("en-US")}`;
}

/** "2025-11-18" -> "Tue, 18 Nov 2025" (falls back to the raw value). */
export function formatJourneyDate(value: string): string {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** "09:42" style countdown from a seconds count, e.g. a seat-hold timer. */
export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
