"use client";

import { useState, type FormEvent } from "react";
import { Check } from "lucide-react";

/** Footer "Eid and holiday rush alerts" signup (local confirmation only). */
export function SubscribeForm() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (email.trim()) setSubscribed(true);
  };

  if (subscribed) {
    return (
      <p className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-rail">
        <Check className="size-4" aria-hidden="true" />
        Thanks — you’re on the list for rush alerts.
      </p>
    );
  }

  return (
    <form className="mt-4 flex max-w-md gap-2" onSubmit={handleSubmit}>
      <input
        type="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email address"
        aria-label="Email address for rush alerts"
        className="h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 text-sm text-slate-900 outline-none transition focus:border-rail focus:ring-2 focus:ring-rail/20"
      />
      <button
        type="submit"
        className="h-11 shrink-0 rounded-lg bg-rail px-5 text-sm font-semibold text-white transition hover:bg-rail-soft"
      >
        Subscribe
      </button>
    </form>
  );
}
