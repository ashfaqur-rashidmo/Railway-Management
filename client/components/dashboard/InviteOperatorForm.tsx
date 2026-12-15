"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

const inputClass =
  "h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus-visible:border-rail focus-visible:ring-3 focus-visible:ring-rail/20";

/** Admin-only form: invite a new operator by name + email (single-use link, 7 days). */
export function InviteOperatorForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setNotice(null);

    if (!name.trim() || !email.trim()) {
      setError("Please enter the operator's name and email.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/admin/operators/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), email: email.trim() }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        email?: string;
        error?: { message?: string };
      } | null;

      if (!response.ok || !data?.ok) {
        setError(data?.error?.message ?? "Could not send the invitation. Try again.");
        return;
      }

      setNotice(
        `Invitation sent to ${data.email ?? email.trim()}. They'll get a single-use link that expires in 7 days.`,
      );
      setName("");
      setEmail("");
      router.refresh();
    } catch {
      setError("Could not send the invitation. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 grid gap-4 sm:grid-cols-2" noValidate>
      <div className="grid gap-2">
        <label htmlFor="invite-name" className="text-sm font-medium text-slate-800">
          Operator name
        </label>
        <input
          id="invite-name"
          name="name"
          type="text"
          required
          autoComplete="off"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={inputClass}
          placeholder="Full name"
        />
      </div>

      <div className="grid gap-2">
        <label htmlFor="invite-email" className="text-sm font-medium text-slate-800">
          Operator email
        </label>
        <input
          id="invite-email"
          name="email"
          type="email"
          required
          autoComplete="off"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={inputClass}
          placeholder="operator@example.com"
        />
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">
          {error}
        </p>
      )}

      {notice && (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-medium text-rail sm:col-span-2">
          {notice}
        </p>
      )}

      <div className="sm:col-span-2">
        <Button
          type="submit"
          disabled={isSubmitting}
          className="h-11 rounded-lg bg-rail px-5 text-sm font-semibold text-white hover:bg-rail-soft"
        >
          {isSubmitting ? "Sending invitation..." : "Send invitation"}
        </Button>
      </div>
    </form>
  );
}
