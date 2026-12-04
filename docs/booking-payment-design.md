# Booking and payment design

| Field | Value |
|---|---|
| Project | Railway Express Tickets |
| Document | Booking & Payment Design |
| Version | 1.0 |
| Date | 2026-12-03 |
| Status | Active — aligns with `requirements-simple.md` |
| Note | Design only; no models, endpoints, or provider code are implemented by this review |

---

## 1. Governing rules

These come directly from `requirements-simple.md` and must not be weakened:

- No seat holds and no automatic hold expiration (BR-16).
- Booking creation does **not** allocate seats.
- Payment success alone does not confirm a booking (BR-09).
- Backend verification is required before confirmation (BR-08).
- All requested seats are allocated together or not at all (BR-10).
- MongoDB transaction + unique compound index `(journeyId, seatNumber)` prevent double allocation (BR-11–BR-13).
- Payment callback processing is idempotent (BR-14).
- Payment succeeded but allocation failed → unconfirmed booking, payment recorded, failure recorded, manual refund flag, **no automatic refund** (BR-15).

The payment provider is **not selected**. All provider-specific details are placeholders until assumption A-05 is confirmed.

---

## 2. Happy path — end to end

```mermaid
sequenceDiagram
    actor P as Passenger
    participant UI as Next.js UI
    participant API as Route Handlers
    participant DB as MongoDB (Mongoose)
    participant GW as Payment provider (TBD)

    P->>UI: Search origin, destination, date
    UI->>API: GET /api/journeys?from=&to=&date=
    API->>DB: Read journeys + unallocated seat count
    API-->>UI: Journeys with availability (informational)
    P->>UI: Select one or more seats
    UI->>API: POST /api/bookings
    API->>DB: Create booking AWAITING_PAYMENT (no seats allocated)
    API-->>UI: Booking id + server-computed amount
    UI->>API: POST /api/payments/checkout
    API->>GW: Create hosted checkout (server credentials, callback URL)
    GW-->>API: Checkout URL
    API-->>UI: Checkout URL
    UI->>GW: Browser redirects to hosted checkout
    P->>GW: Complete payment
    GW->>API: POST /api/payments/callback (server-to-server)
    API->>GW: Verify callback / validate transaction
    API->>DB: Record payment SUCCEEDED (idempotent by providerReference)
    API->>DB: Transaction: allocate all seats + CONFIRMED + ticket
    API-->>GW: 200 OK
    DB-->>API: Confirmation result
    API->>Resend: Send confirmation email (via server service)
    P->>UI: View digital ticket
```

Notes:

- Availability shown during search is a **read-only projection**. It can change before confirmation; it is not a reservation.
- The amount sent to the provider is always computed by the server from the journey's configured fare (A-06). Client-supplied amounts are rejected.

---

## 3. Confirmation transaction (authoritative step)

The confirmation step is the only place seats are allocated. Inside **one MongoDB transaction**:

1. Load the booking and verify it is `AWAITING_PAYMENT` and its payment is `SUCCEEDED`.
2. Validate requested seats: distinct, within `1..capacity`, and no existing `seatallocations` rows for `(journeyId, seatNumber)`.
3. Insert one `seatallocations` document per requested seat.
4. Update the booking to `CONFIRMED`.
5. Insert the `tickets` document with a unique ticket code.
6. Commit.

If any insert hits the unique compound index, MongoDB aborts the transaction. Because all steps share the transaction, **no seats are allocated for a partially successful multi-seat booking** (BR-10).

---

## 4. Failure path — payment succeeded, allocation failed

```mermaid
flowchart TD
    A[Verified payment callback] --> B[Record payment SUCCEEDED idempotently]
    B --> C[Start allocation transaction]
    C --> D{All seats free?}
    D -->|Yes| E[Allocate all seats, CONFIRMED, issue ticket]
    D -->|No| F[Transaction aborts - no seats allocated]
    F --> G[Booking = PAYMENT_RECEIVED_ALLOCATION_FAILED]
    G --> H[Record allocation failure reason]
    H --> I[Set payment.manualRefundRequired = true]
    I --> J[Admin dashboard shows flagged case for manual handling]
```

Mandatory outcomes (BR-15):

| Requirement | How it is satisfied |
|---|---|
| Do not confirm the booking | Booking stays `PAYMENT_RECEIVED_ALLOCATION_FAILED`; no ticket is issued |
| Record the successful payment | `payments.status = SUCCEEDED` is kept |
| Record the allocation failure | `bookings.allocationFailureReason` is set |
| Flag for manual refund handling | `payments.manualRefundRequired = true`, visible in Admin dashboard |
| No automatic refund system | No refund endpoint, no provider refund call, no refund job exists |

The passenger sees a neutral message such as: *"Payment received, but seats could not be assigned. No ticket was issued. Our team will handle this manually."* Do not promise an automatic refund.

---

## 5. Idempotency of callbacks

1. Every successful callback carries a unique provider reference. `payments.providerReference` has a **unique index**.
2. On callback: verify with the provider, then attempt to record the payment. If the reference already exists with `SUCCEEDED`, return `200 OK` with **no state change**.
3. Do not restart the allocation transaction for a replayed callback once the booking has reached a terminal state (`CONFIRMED` or `PAYMENT_RECEIVED_ALLOCATION_FAILED`).
4. Always return a non-error HTTP status to the provider after recording the outcome; retries must not duplicate effects.
5. The browser's return/result page is informational only. It never triggers confirmation.

---

## 6. Validation checklist for the callback

- Callback payload/header verification against the provider (per A-05, once the provider is selected).
- Server-side validation/retrieval of the transaction status — never trust the browser or raw callback alone.
- `providerReference` present and unique.
- `amount` and `currency` match the booking's `fareSnapshot`.
- Booking exists and is in `AWAITING_PAYMENT`.
- Failure or mismatch → record `FAILED` (or a security note) and leave the booking unconfirmed.

---

## 7. State models

### 7.1 Booking

```mermaid
stateDiagram-v2
    [*] --> AWAITING_PAYMENT: create booking (no seats held)
    AWAITING_PAYMENT --> CONFIRMED: verified payment + transaction allocates all seats
    AWAITING_PAYMENT --> PAYMENT_RECEIVED_ALLOCATION_FAILED: payment ok, allocation failed
    AWAITING_PAYMENT --> PAYMENT_FAILED: provider reported failure
    CONFIRMED --> [*]
    PAYMENT_RECEIVED_ALLOCATION_FAILED --> [*]
    PAYMENT_FAILED --> [*]
```

### 7.2 Payment

```mermaid
stateDiagram-v2
    [*] --> INITIATED: checkout created
    INITIATED --> SUCCEEDED: verified callback
    INITIATED --> FAILED: failed/rejected callback
    SUCCEEDED --> [*]
    FAILED --> [*]
```

There are no transitions for cancellation, refund, hold expiry, or waitlist promotion in the MVP.

---

## 8. Email notification

- After a booking becomes `CONFIRMED`, the server service sends a confirmation email through **Resend** containing the booking/ticket reference.
- Email delivery is a side effect of confirmation, not a condition for it.
- Record the outcome in `emaillogs` for Admin monitoring.
- No SMS, push, or cancellation/refund emails exist in the MVP.

---

## 9. Explicitly not implemented

- Temporary seat holds / 10-minute reservations / TTL expiry jobs
- Cancellation endpoints or flows
- Refund endpoints, refund calculation, or automatic refunds
- Waiting lists, quotas, multiple classes, intermediate stops
- Per-person ticket purchase limits
- Provider-specific reference code (the gateway is not selected)
