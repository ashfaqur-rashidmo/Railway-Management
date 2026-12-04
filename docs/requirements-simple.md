# Railway Express Tickets — MVP Requirements & Software Requirements Specification (SRS)

| Field | Value |
|---|---|
| Project | Railway Express Tickets |
| Document | MVP Requirements & SRS |
| Version | 2.0 — supersedes the earlier "Simple Requirements" v1.0 plan |
| Date | 2026-12-03 |
| Status | **Authoritative active specification** |
| Scope | Requirements only. This document does not implement code, install dependencies, or create models. |
| Linked documents | `architecture.md`, `domain-analysis.md`, `database-design.md`, `booking-payment-design.md`, `api-design.md`, `ui-ux-design.md`, `security.md`, `testing.md`, `development-setup.md`, `deployment.md` |

> This file keeps its original filename because it was already the active plan. Its content has been replaced with the approved specification. Older research is preserved in `reference/` and is explicitly historical (see `reference/README.md`).

---

## 1. Product goal (one sentence)

A single Next.js web application where a registered passenger searches trains, sees available seats, books and pays for one or more seats, and receives a digital ticket — with operator and admin dashboards for managing trains, journeys, bookings, and platform activity.

---

## 2. Approved technology stack

### 2.1 Frontend

| Area | Choice |
|---|---|
| Framework | Next.js (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Component library | shadcn/ui |
| Forms | React Hook Form |
| Schema validation | Zod |
| Icons | Lucide React |

### 2.2 Backend

| Area | Choice |
|---|---|
| Runtime | Next.js Route Handlers (same application as the frontend) |
| Language | TypeScript |
| Business logic | Server-side only, inside the Next.js app |
| ODM | Mongoose for MongoDB operations |
| Authentication | Better Auth |
| Authorization | Role-based access control (RBAC), enforced server-side |

### 2.3 Database

| Area | Choice |
|---|---|
| Database | MongoDB (MongoDB Atlas or another compatible MongoDB deployment) |
| ODM | Mongoose |
| Requirement | The deployment **must support multi-document transactions** (Atlas replica set or an equivalent replica set). Transactions protect seat allocation and booking confirmation. |

### 2.4 Additional services

| Service | Purpose | Status |
|---|---|---|
| Resend | Transactional email notifications | Approved |
| Payment gateway | Online payments, compatible with Bangladesh | **NOT SELECTED — decision required before payment implementation** |
| Vercel | Deployment target | Approved |
| Git / GitHub | Version control | Approved |

### 2.5 Strict restrictions

Do **not** use:

- PostgreSQL
- Prisma
- Express.js
- Redis
- Microservices
- Unnecessary backend frameworks
- Unnecessary external services

The application is a **modular monolith**: frontend and backend are one Next.js application. There is no separate frontend project and no separate Express backend.

---

## 3. Roles (exactly three)

| Role | Responsibilities |
|---|---|
| **Passenger** | Register and log in; search trains; view schedules and available seats; book one or multiple seats; make payments; view booking history; access digital tickets. |
| **Operator** | Manage **assigned** trains; manage routes and schedules for assigned trains; manage seat capacity (maximum 100 seats per scheduled journey); view bookings for assigned trains. |
| **Admin** | Manage users and roles; manage operators; manage trains and stations; view **all** bookings and payment records; monitor platform activity. |

Important role notes:

- There is no Guest, Finance, Support, Conductor, or Agent role in the MVP.
- An unauthenticated visitor may see public informational/authentication pages only. Search, booking, and dashboards are authenticated features (see assumption A-02).
- Operators are scoped to their assigned trains. Admins have global permissions.

---

## 4. MVP functional requirements

These 15 features are the complete MVP scope. Nothing outside this list is in scope.

| ID | Feature | Primary role(s) | "Done when" |
|---|---|---|---|
| FR-01 | Passenger registration and login | Passenger, Admin (user management) | A passenger can register, log in, and stay signed in via Better Auth. |
| FR-02 | Role-based access control | All | Every protected page and route handler checks role server-side; unauthorized access is denied. |
| FR-03 | Train management | Admin (global), Operator (assigned trains) | Trains can be created, edited, and viewed within the caller's scope. |
| FR-04 | Station management | Admin | Stations can be created, edited, and viewed. |
| FR-05 | Journey and schedule management | Admin (global), Operator (assigned trains) | A train can be scheduled for a date with an origin, destination, and capacity of at most 100. |
| FR-06 | Train search | Passenger | A passenger can search journeys by origin, destination, and date. |
| FR-07 | Seat availability | Passenger | The system shows how many/which seats remain unallocated for a journey. |
| FR-08 | Ticket booking | Passenger | A passenger creates a booking for one or more seats; allocation happens only after verified payment. |
| FR-09 | Online payment | Passenger | Payment is initiated server-side with a server-computed amount and the callback is verified and idempotent. |
| FR-10 | Booking history | Passenger, Operator (assigned trains), Admin (all) | Each role sees only the bookings allowed by its scope. |
| FR-11 | Digital tickets | Passenger | A confirmed booking produces a ticket with a verifiable code/QR. |
| FR-12 | Email notifications | System (Resend) | A confirmation email with the ticket/booking reference is sent after confirmation. |
| FR-13 | Passenger dashboard | Passenger | Passenger sees their bookings, tickets, and quick search entry point. |
| FR-14 | Operator dashboard | Operator | Operator sees assigned trains, their journeys, capacity, and bookings. |
| FR-15 | Admin dashboard | Admin | Admin manages users/roles, operators, trains, stations, views all bookings/payments, and monitors activity. |

---

## 5. Business rules (must hold in every document and implementation)

| ID | Rule |
|---|---|
| BR-01 | Each scheduled journey has a **maximum of 100 seats**. |
| BR-02 | A passenger can book **multiple seats in one booking**. |
| BR-03 | The total number of confirmed seats must **never exceed available inventory**. |
| BR-04 | Each scheduled journey has **independent seat inventory**. The same physical train operating on different dates has **separate journey inventories**. |
| BR-05 | A passenger cannot receive the same seat as another passenger for the same journey. |
| BR-06 | Operators can only manage **their assigned trains**. |
| BR-07 | Admins have **global** management permissions. |
| BR-08 | **Backend verification is required** before a booking is confirmed. |
| BR-09 | **Payment success alone does not confirm a booking.** |
| BR-10 | All seats in a multi-seat booking must be **allocated together or not at all**. |
| BR-11 | **Concurrency protection is mandatory.** Two passengers must never receive the same seat for the same scheduled journey. |
| BR-12 | Use **MongoDB transactions** where appropriate, and ensure the MongoDB deployment supports transactions. |
| BR-13 | Use suitable database indexes and constraints, including a **unique compound index for journey and seat allocation**. |
| BR-14 | **Payment callback processing must be idempotent.** |
| BR-15 | If payment succeeds but seat allocation fails: **do not confirm the booking; record the successful payment; record the allocation failure; flag the case for manual refund handling; do not implement an automatic refund system.** |
| BR-16 | **No temporary seat holds and no automatic hold expiration** in the MVP. |
| BR-17 | For the simplified MVP, each scheduled journey has **one origin and one destination**. Intermediate boarding/destination selection is excluded (see A-01). |

### 5.1 Booking and payment consistency (authoritative flow)

1. Booking creation records intent (`AWAITING_PAYMENT`) and **does not reserve seats**.
2. The passenger pays; the gateway calls the public callback endpoint.
3. The server verifies the callback with the payment provider and records the payment as `SUCCEEDED`.
4. Only then, inside a **MongoDB transaction**, the server allocates all requested seats and confirms the booking.
5. A unique compound index on `(journeyId, seatNumber)` is the final guard against double allocation.
6. If allocation fails for any requested seat, the transaction aborts, **no seats are allocated**, the booking stays unconfirmed, the successful payment is kept, the failure is recorded, and the case is flagged for **manual** refund handling.

An idempotency key (unique provider reference) ensures a replayed callback causes no second payment record and no second allocation attempt with different effects.

---

## 6. Features explicitly excluded from the MVP

Do not implement or document these as MVP features:

- Ticket cancellation
- Refund functionality (including automatic refunds)
- Waiting lists
- Multiple seat classes
- Temporary 10-minute seat reservations (or any seat holds)
- Intermediate boarding and destination selection
- Per-person ticket purchase limits

Also out of scope: quotas, concessions, agent accounts, conductor/TTE apps, SMS/push notifications, multi-gateway routing, dynamic pricing, separate backend services, workers, and message brokers.

Value-adding research about these topics is preserved in `reference/` as historical reading only.

---

## 7. Documented assumptions awaiting confirmation

These are **not silent decisions**. Confirm them before implementation proceeds.

| ID | Assumption | Why it matters | Owner |
|---|---|---|---|
| A-01 | Each scheduled journey has **one origin and one destination**; no intermediate boarding or destination selection in the MVP. | Simplifies seat allocation to "one seat = one passenger per journey". The segment-reuse model in `reference/domain-analysis.md` is **not** the MVP model. | Product / Operations |
| A-02 | Unauthenticated visitors may view public informational and auth pages only; train search and availability require a Passenger session. | Determines which route handlers are public. There are exactly three roles, so no "Guest" role is created. | Product |
| A-03 | Seats are labelled `1..capacity` per scheduled journey. | Determines seat identifiers and the unique index key. | Operations |
| A-04 | Currency is BDT because the gateway must be Bangladesh-compatible. | Determines payment amount formatting and validation. | Finance |
| A-05 | The selected gateway will support hosted redirect checkout, a server-to-server callback, and server-side verification of the callback. | Determines the payment adapter design; provider is not yet selected. | Tech Lead |
| A-06 | Fare is a single server-configured amount per scheduled journey; no classes, concessions, or dynamic pricing. | Keeps payment amounts authoritative and server-computed. | Finance / Product |
| A-07 | Testing tooling is not fixed by this specification; no test dependencies are added by this documentation review. | Avoids unapproved dependency additions. | Tech Lead |

---

## 8. Non-functional expectations

| Area | Expectation |
|---|---|
| Correctness | Seat and money invariants override throughput. No oversell, no double allocation. |
| Security | HTTPS everywhere; secrets only in server environment; server-side validation and authorization on every protected operation. |
| Validation | Zod schemas on all mutating route handlers; client validation with React Hook Form + Zod is a convenience, not a substitute. |
| Data access | Database credentials and Mongoose models are server-only; never imported into client components. |
| Reliability | Idempotent callbacks; MongoDB transactions on allocation/confirmation; flagged manual handling for allocation failures. |
| Accessibility | Keyboard-usable forms and clear status messages on all passenger screens. |
| Observability | Admin dashboard surfaces bookings, payments, and flagged manual-refund cases; structured server logs are expected. |

---

## 9. Acceptance criteria (definition of done for the MVP)

- [ ] A passenger can register, log in, and log out with Better Auth.
- [ ] A user with the wrong role cannot access another role's page or route handler.
- [ ] Admin can manage users/roles, operators, trains, and stations; operator can manage only assigned trains and their journeys/schedules/capacity.
- [ ] Journey capacity never exceeds 100 seats; each train/date pair is an independent journey.
- [ ] Search returns matching journeys with accurate availability.
- [ ] A passenger can book multiple seats; either all are allocated or none are.
- [ ] Two concurrent requests for the same seat on the same journey result in at most one confirmed booking.
- [ ] No booking is confirmed without server-side verification of payment.
- [ ] A replayed payment callback creates no second payment record or allocation.
- [ ] If payment succeeds but allocation fails, the booking is not confirmed, the payment is recorded, the failure is recorded, and the case is flagged for manual refund handling.
- [ ] A confirmed booking produces a digital ticket and a Resend confirmation email.
- [ ] Passenger, operator, and admin dashboards show only the data allowed by their scope.
- [ ] No excluded feature (cancellation, refund, waitlist, classes, holds, intermediate stops, purchase limits) is present.

---

## 10. Document map

Start with this file, then read: `domain-analysis.md` → `architecture.md` → `database-design.md` → `booking-payment-design.md` → `api-design.md` → `ui-ux-design.md` → `security.md` → `testing.md` → `development-setup.md` → `deployment.md`.

`reference/` contains historical research from an earlier, larger design exercise. It is **not** the current plan; see `reference/README.md` for the correction map.
