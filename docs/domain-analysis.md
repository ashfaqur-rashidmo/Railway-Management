# Domain Analysis — simplified MVP model

| Field | Value |
|---|---|
| Project | Railway Express Tickets |
| Document | Domain Analysis (MVP) |
| Version | 1.0 |
| Date | 2026-12-03 |
| Status | Active — aligns with `requirements-simple.md` |
| Note | Conceptual model only. No Mongoose models or code are created by this document. |

---

## 1. Purpose and the key simplification

This document defines the domain vocabulary used by the active specification. It is deliberately smaller than the archived `reference/domain-analysis.md`.

> **Documented assumption A-01 (needs confirmation):** each scheduled journey has **one origin and one destination**. There is no intermediate boarding or destination selection in the MVP. The archived segment-reuse model (one physical seat sold to several passengers on different legs of the same day) is **not** the MVP model.

Because of this assumption, the MVP rule is simple: **one seat on one scheduled journey belongs to at most one passenger.**

---

## 2. Core concepts

| Concept | Meaning in the MVP |
|---|---|
| **Station** | A physical railway location with a stable code and name, managed by Admin. |
| **Train** | A persistent service identity (number/name). Managed globally by Admin and, for assigned trains, by Operator. |
| **Operator assignment** | The link between an Operator user and the trains they may manage. Operators cannot see or change unassigned trains. |
| **Scheduled journey (journey)** | A train on a specific travel date, with one origin station, one destination station, and a capacity of at most 100 seats. The same train on a different date is a **different** journey with **independent** inventory (BR-04). |
| **Seat** | A reservable unit of a scheduled journey, labelled `1..capacity` (assumption A-03). There is one seat class only (multiple seat classes are an excluded feature). |
| **Seat allocation** | The claim of one seat for one confirmed booking on one journey. Unique per `(journey, seat)` (BR-05, BR-13). |
| **Booking** | A passenger's request for one or more seats on a journey. Created as `AWAITING_PAYMENT`; it reserves **no** seats at creation. |
| **Payment** | The provider transaction tied to a booking. Success is recorded independently of allocation. |
| **Ticket** | Proof of a **confirmed** booking, carrying the booking reference and a verifiable code/QR. |
| **Email notification** | A Resend message sent after confirmation, containing the booking/ticket reference. |
| **Activity log** | A server-side record used by the Admin dashboard to monitor platform activity, including flagged manual-refund cases. |

---

## 3. Relationships

```mermaid
erDiagram
    USER ||--o{ BOOKING : "passenger (role=PASSENGER)"
    USER ||--o| OPERATOR_ASSIGNMENT : "operator (role=OPERATOR)"
    OPERATOR_ASSIGNMENT }o--|| TRAIN : "assigned trains"
    TRAIN ||--o{ JOURNEY : "scheduled on dates"
    STATION ||--o{ JOURNEY : "as origin or destination"
    JOURNEY ||--o{ SEAT_ALLOCATION : "at most capacity (<=100)"
    BOOKING ||--o{ SEAT_ALLOCATION : "one per requested seat"
    BOOKING ||--|| PAYMENT : "funded by"
    BOOKING ||--|| TICKET : "produces when confirmed"
    BOOKING ||--o{ EMAIL_NOTIFICATION : "triggers"
```

Cardinality notes:

- A booking contains **one or more** seats (BR-02), and all are allocated together or not at all (BR-10).
- A journey has **at most 100** seat allocations (BR-01, BR-03).
- A payment belongs to one booking; callback replays do not create a second payment (BR-14).
- A ticket exists only for a confirmed booking (BR-08, BR-09).

---

## 4. Domain invariants

1. Journey capacity is at most 100 (BR-01).
2. Confirmed seat count for a journey never exceeds its capacity (BR-03).
3. Each journey has independent inventory; date is part of journey identity (BR-04).
4. The same seat is never allocated to two bookings for the same journey (BR-05, BR-11).
5. Operator scope is limited to assigned trains (BR-06); Admin scope is global (BR-07).
6. Allocation and confirmation happen in one MongoDB transaction after payment verification (BR-08, BR-09, BR-12).
7. A multi-seat booking is all-or-nothing (BR-10).
8. Payment success does not imply a confirmed booking; failure handling follows BR-15.
9. No holds exist, so no hold lifecycle or expiry rule exists (BR-16).
10. One origin and one destination per journey (A-01); one seat class (exclusion).

---

## 5. Lifecycle states

### 5.1 Booking

| State | Meaning |
|---|---|
| `AWAITING_PAYMENT` | Booking intent created. **No seats allocated.** |
| `CONFIRMED` | Payment verified and all requested seats allocated in one transaction. Ticket issued. |
| `PAYMENT_RECEIVED_ALLOCATION_FAILED` | Payment succeeded but seats could not be allocated. Booking is **not** a valid ticket; flagged for manual refund handling. |
| `PAYMENT_FAILED` | Provider reported failure; no allocation attempted. |

There is **no** `CANCELLED`, `REFUNDED`, `WAITLISTED`, or `HOLD_EXPIRED` state in the MVP.

### 5.2 Payment

| State | Meaning |
|---|---|
| `INITIATED` | Checkout session created server-side. |
| `SUCCEEDED` | Provider callback verified and recorded (may still be awaiting/failed allocation). |
| `FAILED` | Provider reported failed or rejected payment. |

---

## 6. Deliberately not in this model

The following concepts exist only in the historical archive and are **not** part of the MVP domain:

- Journey segments `[originSequence, destinationSequence)` and seat reuse across legs
- Intermediate stops, stop sequences, berth types, coaches, multiple classes
- Quotas, Tatkal/RAC/waitlists, concessions, purchase limits
- Seat holds, hold expiry, fencing tokens, no-shows, turnover rules
- Cancellation, refunds, refund policies, automatic refunds

If any of these is required later, it must be introduced through an approved change to `requirements-simple.md` first, not by reviving archived text.

---

## 7. Worked example (MVP)

1. Admin creates stations Dhaka and Chattogram, and train *Subarna Express*.
2. Operator (assigned to that train) schedules a journey for `2026-12-05`, origin Dhaka, destination Chattogram, capacity 100.
3. Passenger searches that route/date and sees 100 seats available.
4. Passenger books seats 12 and 13 (two seats, one booking) — no seats are held yet.
5. Payment succeeds; the verified callback records `SUCCEEDED`.
6. A MongoDB transaction allocates seats 12 and 13 and sets the booking to `CONFIRMED`. If either seat is already allocated, the transaction aborts, both seats stay free, and the manual-refund flag is set.
7. A digital ticket and a Resend confirmation email are produced only in the confirmed case.
