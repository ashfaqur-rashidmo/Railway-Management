# Security design

| Field | Value |
|---|---|
| Project | Railway Express Tickets |
| Document | Security |
| Version | 1.0 |
| Date | 2026-12-03 |
| Status | Active — aligns with `requirements-simple.md` |
| Note | Design only; no security code or dependencies are added by this review |

---

## 1. Authentication

- Use **Better Auth** for registration, login, logout, and sessions. Do not build a custom password/session system.
- Sessions are managed by Better Auth using httpOnly cookies; tokens are not stored in browser local storage.
- Passwords are handled by Better Auth; application code never reads or logs plain-text passwords.
- Exactly three roles: `PASSENGER`, `OPERATOR`, `ADMIN` (FR-02). There is no Guest role in authorization logic; unauthenticated users simply cannot access protected operations.

---

## 2. Authorization (RBAC + ownership)

| Operation | Passenger | Operator | Admin |
|---|---|---|---|
| Search, availability, booking, payment, own tickets/history | Yes | — | Global view |
| Manage assigned trains, their journeys/capacity, view their bookings | — | Yes (assigned only) | Yes (global) |
| Manage users/roles, operators, trains/stations globally, view all bookings/payments, monitor activity | — | — | Yes |

Rules:

1. Deny by default: every protected Route Handler checks authentication and role **before** database access.
2. Ownership: a Passenger can read only their own bookings and tickets.
3. Scope: an Operator's queries are filtered by `trains.assignedOperatorIds`. Unassigned trains are treated as not found.
4. UI hiding is a convenience; server checks are the enforcement point.
5. Admin role changes are sensitive and recorded in `activitylogs` for monitoring.

---

## 3. Server/client boundary

- Mongoose models, MongoDB connection strings, Better Auth secrets, Resend keys, and payment credentials are **server-only**.
- Never import `server/*` modules into client components.
- Route Handlers are the only API surface; clients never connect to MongoDB or the payment provider directly.
- Environment variables with secrets are read on the server only and are never exposed through `NEXT_PUBLIC_*` variables.

---

## 4. Input validation

- Zod validates every mutating request on the server; React Hook Form + Zod on the client is a convenience only.
- Strictly enforced inputs: seat numbers (distinct, within capacity), journey/date existence, role values, email format, and server-computed fare amounts.
- Client-supplied amounts, statuses, role fields, or booking references are never trusted for state changes.
- Free text is length-bounded.

---

## 5. Booking and payment safety

1. A booking is never confirmed from the browser return page.
2. The callback endpoint is unauthenticated by design but must be verified against the selected provider before any state change (A-05).
3. `payments.providerReference` is unique: callback replays are idempotent (BR-14).
4. Amount and currency are compared against the server's `fareSnapshot`.
5. Confirmation happens only after a verified payment **and** a successful MongoDB transaction that allocates all seats.
6. Allocation failure keeps the payment recorded and flags manual refund handling — no automatic refund code path exists (BR-15).
7. No ticket is issued for an unconfirmed booking.

---

## 6. Data protection

- HTTPS everywhere (Vercel provides TLS).
- Store only data needed for the 15 MVP features; no identity documents, payment card data, or extra passenger fields.
- Do not log secrets, full personal identifiers, or provider credentials.
- Ticket QR codes encode the ticket/booking reference only, not a signed payment credential.
- Email addresses and booking data are visible only by role/ownership rules above.
- MongoDB access uses a dedicated user with least-privilege credentials stored in the deployment environment.

---

## 7. Threat notes (practical controls)

| Threat | Control |
|---|---|
| Privilege escalation via client-supplied role | Role read from authenticated server session; never from request body |
| Horizontal data access (another passenger's booking) | Ownership checks in every read handler |
| Operator accessing unassigned trains | Server-side assignment filter |
| Replayed payment callback | Unique provider reference + idempotent handler |
| Tampered amount | Server-computed `fareSnapshot` used for comparison |
| Double seat allocation | MongoDB transaction + unique compound index |
| Secret leakage to browser | Server-only module boundary; no `NEXT_PUBLIC_*` secrets |
| Ticket forgery | Tickets only exist server-side for `CONFIRMED` bookings; QR is a reference lookup |

---

## 8. Pre-launch checklist

- [ ] Better Auth configured with exactly three roles and httpOnly session cookies.
- [ ] Every Route Handler tested for unauthenticated and wrong-role access.
- [ ] Ownership and operator-scope checks verified.
- [ ] Secrets present only in Vercel/MongoDB environment settings.
- [ ] Zod validation on all mutations.
- [ ] Callback verification and replay test passing.
- [ ] Allocation concurrency test passing (see `testing.md`).
- [ ] No excluded feature or extra role present.
