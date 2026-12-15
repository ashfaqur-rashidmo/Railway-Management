"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type InvitationDetails = {
  name: string;
  email: string;
  expiresAt: string;
};

const inputClass =
  "h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition-colors placeholder:text-slate-400 focus-visible:border-rail focus-visible:ring-3 focus-visible:ring-rail/20";

/**
 * Acceptance form for an admin operator invitation.
 * The token comes from the emailed link; the account (and OPERATOR role)
 * is created server-side by /api/admin/operators/accept.
 */
export function OperatorInviteAcceptForm({ token }: { token: string }) {
  const [details, setDetails] = useState<InvitationDetails | null>(null);
  const [loadError, setLoadError] = useState<string | null>(() =>
    token
      ? null
      : "This invitation link is invalid. Ask the admin to send a new invitation.",
  );
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch(
          `/api/admin/operators/accept?token=${encodeURIComponent(token)}`,
        );
        const data = (await response.json().catch(() => null)) as
          | InvitationDetails
          | { error?: { message?: string } }
          | null;
        if (cancelled) return;
        if (!response.ok) {
          setLoadError(
            (data as { error?: { message?: string } } | null)?.error?.message ??
              "This invitation link is invalid or has expired. Ask the admin to send a new invitation.",
          );
          return;
        }
        const invitation = data as InvitationDetails;
        setDetails(invitation);
        setName(invitation.name);
      } catch {
        if (!cancelled) {
          setLoadError("Could not load this invitation. Check your connection and try again.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Password and confirm password do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch("/api/admin/operators/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, name: name.trim(), password }),
      });
      const data = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: { message?: string };
      } | null;

      if (!response.ok || !data?.ok) {
        setError(data?.error?.message ?? "Could not create your account. Try again.");
        return;
      }

      setDone(true);
      setPassword("");
      setConfirmPassword("");
    } catch {
      setError("Could not create your account. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (loadError) {
    return (
      <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
        {loadError}
      </p>
    );
  }

  if (done) {
    return (
      <div className="grid gap-4">
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm font-medium text-rail">
          Your operator account is ready. Sign in with {details?.email} to
          open the operator dashboard.
        </p>
        <Link
          href="/signin"
          className="inline-flex h-11 items-center justify-center rounded-lg bg-rail px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-rail-soft"
        >
          Go to sign in
        </Link>
      </div>
    );
  }

  if (!details) {
    return <p className="text-sm text-slate-500">Loading your invitation...</p>;
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-5" noValidate>
      <div className="grid gap-1.5 rounded-lg bg-slate-50 px-3 py-2.5 text-sm text-slate-600">
        <p>
          Invited as <span className="font-semibold text-slate-900">{details.name}</span>
        </p>
        <p>
          Email <span className="font-semibold text-slate-900">{details.email}</span>
        </p>
        <p>
          Link expires{" "}
          {new Date(details.expiresAt).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </p>
      </div>

      <div className="grid gap-2">
        <label htmlFor="inviteName" className="text-sm font-medium text-slate-800">
          Full name
        </label>
        <input
          id="inviteName"
          name="name"
          type="text"
          required
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={inputClass}
          placeholder="Your name"
        />
      </div>

      <div className="grid gap-2">
        <label htmlFor="invitePassword" className="text-sm font-medium text-slate-800">
          Set a password
        </label>
        <input
          id="invitePassword"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={inputClass}
          placeholder="At least 8 characters"
        />
      </div>

      <div className="grid gap-2">
        <label htmlFor="inviteConfirmPassword" className="text-sm font-medium text-slate-800">
          Confirm password
        </label>
        <input
          id="inviteConfirmPassword"
          name="confirmPassword"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          className={inputClass}
          placeholder="Repeat your password"
        />
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <Button type="submit" disabled={isSubmitting} className="h-11 w-full rounded-lg bg-rail text-sm font-semibold text-white hover:bg-rail-soft">
        {isSubmitting ? "Creating account..." : "Accept invitation"}
      </Button>
    </form>
  );
}
