# Database design — MongoDB + Mongoose

| Field | Value |
|---|---|
| Project | Railway Express Tickets |
| Document | Database Design |
| Version | 1.0 |
| Date | 2026-12-03 |
| Status | Active — aligns with `requirements-simple.md` |
| Note | This document describes schemas in prose/tables. **No Mongoose model files are created by this review.** |

---

## 1. Database choice and requirement

- Database: **MongoDB** (MongoDB Atlas or another compatible deployment).
- ODM: **Mongoose** in server-side code only.
- The deployment **must support multi-document transactions** (BR-12). Use an Atlas cluster or a replica set; a standalone mongod cannot run transactions.
- Relationships use document references (`ObjectId`) where appropriate. No PostgreSQL, no Prisma, no Redis.

---

## 2. Collections overview

| Collection | Owner module | Purpose |
|---|---|---|
| `users`, `sessions`, `accounts`, `verifications` | Better Auth (via its Mongoose adapter) | Authentication, sessions, role field |
| `stations` | stations | Station reference data |
| `trains` | trains | Train identity and operator assignments |
| `journeys` | journeys | A train on a date with one origin, one destination, capacity ≤ 100 |
| `seatallocations` | bookings | The authoritative claim of a seat for a journey |
| `bookings` | bookings | Passenger booking intent, requested seats, status, fare snapshot |
| `payments` | payments | Provider transaction record and idempotency |
| `tickets` | tickets | Ticket reference and verifiable code for confirmed bookings |
| `emaillogs` | services (Resend) | Delivery record for confirmation emails |
| `activitylogs` | admin | Platform activity and flagged manual-refund cases |

Field lists below are the **logical schema**; Mongoose enforces types and validation at the server boundary.

---

## 3. Authentication collections (Better Auth)

Better Auth owns these collections. Do not hand-roll passwords, sessions, or token storage.

| Collection | Key fields | Notes |
|---|---|---|
| `users` | `email` (unique), `name`, `role`, timestamps | `role` is one of `PASSENGER`, `OPERATOR`, `ADMIN`. Add it through Better Auth's additional-field configuration so it is part of the authenticated session/context. |
| `sessions` | `userId`, token, expiry | Managed by Better Auth; httpOnly cookies on the client. |
| `accounts` | `userId`, provider details | Managed by Better Auth. |
| `verifications` | identifier, value, expiry | Managed by Better Auth if email verification is enabled. |

Authorization always re-checks `role` on the server; UI hiding is not authorization.

---

## 4. Domain collections

### 4.1 `stations`

| Field | Type / rule |
|---|---|
| `code` | string, unique, short stable code |
| `name` | string, required |
| `active` | boolean, default true |

### 4.2 `trains`

| Field | Type / rule |
|---|---|
| `code` / `name` | string, required, unique code |
| `assignedOperatorIds` | array of `ObjectId` refs to `users` with role `OPERATOR` |
| `active` | boolean |

Operator scope is checked against `assignedOperatorIds`. Admin scope is unrestricted.

### 4.3 `journeys`

| Field | Type / rule |
|---|---|
| `trainId` | `ObjectId` ref to `trains` |
| `date` | travel date (string `YYYY-MM-DD` or date-only value) |
| `originStationId`, `destinationStationId` | `ObjectId` refs to `stations`; one origin and one destination only (A-01) |
| `capacity` | integer, **1–100** (BR-01) |
| `fareAmount` | server-configured amount for the journey (A-06) |
| `active` | boolean |

Unique index on `(trainId, date)`: the same train on different dates is a different journey with independent inventory (BR-04).

### 4.4 `seatallocations`

| Field | Type / rule |
|---|---|
| `journeyId` | `ObjectId` ref to `journeys` |
| `seatNumber` | integer in `1..capacity` (A-03) |
| `bookingId` | `ObjectId` ref to `bookings` |

**Unique compound index on `(journeyId, seatNumber)`** (BR-05, BR-13). This is the final authority preventing two passengers from receiving the same seat on the same journey. Allocation rows are created only inside the confirmation transaction.

### 4.5 `bookings`

| Field | Type / rule |
|---|---|
| `passengerId` | `ObjectId` ref to `users` (role `PASSENGER`) |
| `journeyId` | `ObjectId` ref to `journeys` |
| `requestedSeats` | array of distinct integers; length ≥ 1 |
| `status` | `AWAITING_PAYMENT` \| `CONFIRMED` \| `PAYMENT_RECEIVED_ALLOCATION_FAILED` \| `PAYMENT_FAILED` |
| `fareSnapshot` | amount + currency captured at creation; amount is server-computed |
| `allocationFailureReason` | optional string, set on allocation failure |
| timestamps | created/updated |

Indexes: `{ passengerId, createdAt }` for booking history; `{ journeyId }` for operator/admin views.

### 4.6 `payments`

| Field | Type / rule |
|---|---|
| `bookingId` | `ObjectId` ref to `bookings` |
| `provider` | name of the selected gateway (TBD) |
| `providerReference` | unique provider transaction/reference id — **idempotency key** |
| `amount`, `currency` | must match `booking.fareSnapshot` |
| `status` | `INITIATED` \| `SUCCEEDED` \| `FAILED` |
| `manualRefundRequired` | boolean, default false |
| `failureReason` | optional string for allocation failure |
| timestamps | created/updated |

Unique index on `providerReference` (BR-14): a replayed callback cannot create a second successful payment. When allocation fails after a successful payment, keep `status: SUCCEEDED`, set `manualRefundRequired: true`, and record the failure — **no automatic refund** (BR-15).

### 4.7 `tickets`

| Field | Type / rule |
|---|---|
| `bookingId` | unique `ObjectId` ref to `bookings` |
| `ticketCode` | unique string; the QR payload |
| `issuedAt` | timestamp |

Created only when the booking is `CONFIRMED`.

### 4.8 `emaillogs`

| Field | Type / rule |
|---|---|
| `bookingId` | `ObjectId` ref |
| `type` | `BOOKING_CONFIRMATION` |
| `providerMessageId` | Resend message id, when available |
| `status` | sent / failed |

### 4.9 `activitylogs`

| Field | Type / rule |
|---|---|
| `actorId` | `ObjectId` ref to `users` |
| `action`, `target` | strings describing the action and affected record |
| `metadata` | small object; flagged manual-refund cases appear here |
| `timestamp` | date |

Used by the Admin dashboard to monitor platform activity. Append-only in practice.

---

## 5. Indexes and constraints

| Index | Collection | Fields | Purpose |
|---|---|---|---|
| Unique | `users` | `email` | Better Auth identity |
| Unique | `stations` | `code` | Stable station codes |
| Unique | `trains` | `code` | Stable train codes |
| Unique | `journeys` | `(trainId, date)` | Independent journey per train/date (BR-04) |
| **Unique compound** | `seatallocations` | `(journeyId, seatNumber)` | No two passengers get the same seat on one journey (BR-05, BR-11, BR-13) |
| Index | `seatallocations` | `bookingId` | Find seats for a booking |
| Index | `bookings` | `(passengerId, createdAt)` | Passenger booking history |
| Index | `bookings` | `journeyId` | Operator/admin booking views |
| Unique | `payments` | `providerReference` | Idempotent callbacks (BR-14) |
| Index | `payments` | `bookingId` | Payment lookup for a booking |
| Unique | `tickets` | `bookingId`, `ticketCode` | One ticket per confirmed booking |
| Index | `activitylogs` | `(timestamp, actorId)` | Admin monitoring |

---

## 6. Transaction boundary

Allocation and confirmation happen together:

1. Start a MongoDB session/transaction.
2. Verify all requested seats are within `1..capacity`, distinct, and unallocated for the journey.
3. Insert one `seatallocations` row per requested seat. The unique compound index is the final guard.
4. Set `bookings.status = CONFIRMED`.
5. Create the `tickets` document.
6. Commit.

If any step fails (including a duplicate-key error), the transaction aborts: **no seats are allocated and the booking is not confirmed**. The payment record made before this transaction is kept, and BR-15 failure handling applies.

See `booking-payment-design.md` for the full sequence and failure rules.

---

## 7. Data access rules

- Mongoose models and the MongoDB URI live only in `server/database` and server-side modules.
- Client components never import database code or credentials.
- Requests are validated with Zod before any database mutation.
- Role and ownership checks are applied in the server layer, not only in the UI.
- Fare amounts always come from the server (A-06); client-supplied amounts are rejected.

---

## 8. What is intentionally absent

No collections for: holds/reservations with TTL, seat classes, coaches/berths, route segments/stops, quotas, waitlists, cancellations, refunds, or automatic refund processing. Reintroducing any of these requires an approved change to `requirements-simple.md`.
