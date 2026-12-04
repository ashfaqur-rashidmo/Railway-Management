# API design — Next.js Route Handlers

| Field | Value |
|---|---|
| Project | Railway Express Tickets |
| Document | API Design |
| Version | 1.0 |
| Date | 2026-12-03 |
| Status | Active — aligns with `requirements-simple.md` |
| Note | Contract description only; no route handler files are created by this review |

---

## 1. API conventions

- All endpoints are **Next.js Route Handlers** under `src/app/api/`. There is no Express API and no separate backend.
- Every protected endpoint: authenticate with Better Auth, check role, and check ownership where relevant (see `security.md`).
- Every mutating request is validated with **Zod** on the server. Client-side Zod is a convenience only.
- JSON in, JSON out. Amounts are never accepted from the client for payment confirmation.
- Responses use stable error shapes (section 5).
- Payments use a public, server-to-server callback endpoint; it does not require a user session but must be idempotent and verified with the provider.

---

## 2. Endpoint catalogue

Roles shown are the **minimum** required. Admin may access global views of the same data; Operator is limited to assigned trains.

### 2.1 Authentication

| Method | Path | Role | Purpose |
|---|---|---|---|
| `*` | `/api/auth/[...all]` | Public | Better Auth handler (sign-in, sign-up, sign-out, session) — path follows Better Auth's Next.js integration |

### 2.2 Reference data and journeys

| Method | Path | Role | Purpose |
|---|---|---|---|
| `GET` | `/api/stations` | Passenger / Operator / Admin | List stations |
| `POST` | `/api/stations` | Admin | Create station |
| `PATCH` | `/api/stations/[id]` | Admin | Edit station |
| `GET` | `/api/trains` | Passenger / Operator / Admin | List trains (operator result restricted to assigned trains) |
| `POST` | `/api/trains` | Admin | Create train |
| `PATCH` | `/api/trains/[id]` | Admin, Operator (assigned only) | Edit train / assignment scope |
| `GET` | `/api/journeys` | Passenger | **Search**: query `origin`, `destination`, `date`; returns journeys + availability |
| `POST` | `/api/journeys` | Admin, Operator (assigned trains only) | Schedule a journey: train, date, origin, destination, capacity ≤ 100, fare |
| `GET` | `/api/journeys/[id]` | Passenger / Operator / Admin | Journey detail and unallocated seat list/count |
| `PATCH` | `/api/journeys/[id]` | Admin, Operator (assigned only) | Edit journey capacity/schedule within limits |

No endpoint supports intermediate stops, seat classes, quotas, or segment selection.

### 2.3 Bookings, payments, tickets

| Method | Path | Role | Purpose |
|---|---|---|---|
| `POST` | `/api/bookings` | Passenger | Create `AWAITING_PAYMENT` booking with requested seats; **allocates no seats** |
| `GET` | `/api/bookings` | Passenger (own), Operator (assigned trains), Admin (all) | Booking history, role-scoped |
| `GET` | `/api/bookings/[id]` | Owner Passenger, Operator (assigned), Admin | Booking detail and status |
| `POST` | `/api/payments/checkout` | Passenger (owner of booking) | Create hosted checkout session; amount from `fareSnapshot` |
| `POST` | `/api/payments/callback` | Public (provider only, verified) | Idempotent provider callback: verify, record payment, attempt confirmation transaction |
| `GET` | `/api/tickets/[bookingId]` | Owner Passenger, Admin | Digital ticket for a `CONFIRMED` booking; 404 otherwise |

There is **no** cancel, refund, hold, waitlist, or purchase-limit endpoint.

### 2.4 Administration and dashboards

| Method | Path | Role | Purpose |
|---|---|---|---|
| `GET` / `PATCH` | `/api/admin/users` , `/api/admin/users/[id]` | Admin | Manage users and roles |
| `GET` / `POST` / `PATCH` | `/api/admin/operators` , `/api/admin/operators/[id]` | Admin | Manage operators and their assignments |
| `GET` | `/api/admin/payments` | Admin | View all payment records, including `manualRefundRequired` flags |
| `GET` | `/api/admin/activity` | Admin | Platform activity log for monitoring |
| `GET` | `/api/operator/trains` | Operator | Assigned trains |
| `GET` | `/api/operator/bookings` | Operator | Bookings for assigned trains |

Admin and Operator dashboards may also consume the read endpoints in sections 2.2–2.3 with broader scope, subject to the same authorization checks.

---

## 3. Representative request/response shapes

### 3.1 Create booking

```json
{
  "journeyId": "ObjectId-string",
  "requestedSeats": [12, 13]
}
```

Response: `201 Created` with booking id, status `AWAITING_PAYMENT`, and server-computed `fareSnapshot`. A client-supplied `amount` field is ignored/rejected.

### 3.2 Search

`GET /api/journeys?origin=DHK&destination=CTC&date=2026-12-05`

Response: journeys with train identity, times, fare, and unallocated seat count. This data is informational and is not a seat hold.

### 3.3 Payment callback

Provider-specific fields are intentionally unspecified until the gateway is selected (A-05). The handler must verify the callback with the provider, match `providerReference`, `amount`, and `currency` against the booking, record the payment idempotently, then run the confirmation transaction described in `booking-payment-design.md`.

---

## 4. HTTP status conventions

| Situation | Status |
|---|---|
| Validation failure (Zod) | 400 |
| Unauthenticated | 401 |
| Wrong role / out-of-scope resource / wrong owner | 403 (or neutral 404 where enumeration must be avoided) |
| Resource not found | 404 |
| Seat no longer available / duplicate allocation (conflict) | 409 |
| Unexpected server error | 500 with a generic message |
| Replayed callback, no state change | 200 |
| Successful create | 201 |

---

## 5. Error response shape

```json
{
  "error": {
    "code": "SEAT_ALLOCATION_FAILED",
    "message": "Seats could not be assigned for this booking.",
    "details": {}
  }
}
```

Rules:

- Never expose stack traces, MongoDB credentials, provider secrets, or internal queries.
- `code` is stable and documented; `message` is safe to show to the user.
- Allocation failure returns a neutral message; the internal failure reason is stored server-side and flagged for manual handling.

---

## 6. Authorization and scope rules

1. Passenger can read only their own bookings/tickets.
2. Operator can read/manage only assigned trains, their journeys, and bookings for those trains.
3. Admin can read/manage everything.
4. Role checks happen in the Route Handler or server module **before** database access.
5. The callback endpoint is the only unauthenticated mutation endpoint and is protected by provider verification + idempotency.

---

## 7. Consistency with other documents

- Statuses: `AWAITING_PAYMENT`, `CONFIRMED`, `PAYMENT_RECEIVED_ALLOCATION_FAILED`, `PAYMENT_FAILED` — see `domain-analysis.md`.
- Payments: `INITIATED`, `SUCCEEDED`, `FAILED` — see `database-design.md`.
- Allocation and failure behavior: see `booking-payment-design.md`.
- Roles and forbidden features: see `requirements-simple.md`.
