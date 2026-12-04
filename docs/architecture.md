# Architecture — modular monolith in one Next.js application

| Field | Value |
|---|---|
| Project | Railway Express Tickets |
| Document | Architecture (MVP) |
| Version | 1.0 |
| Date | 2026-12-03 |
| Status | Active — aligns with `requirements-simple.md` |
| Scope | Design only; no code is created by this document |

---

## 1. Architectural style

The system is a **modular monolith**: one deployable Next.js application containing the UI, Route Handler APIs, business logic, and database access. Frontend and backend are separated by **module boundaries**, not by deployment units.

There is no Express server, no separate frontend project, no worker process, no queue, and no cache service. All correctness is enforced in MongoDB through transactions and indexes.

### 1.1 Why this style

- Booking, allocation, and payment must be consistent in one transaction — distributing them would add failure modes.
- The team is small and the scope is a fixed 15-feature MVP.
- Module folders give a clean extraction seam later without introducing microservices now.

---

## 2. System context

```mermaid
flowchart LR
    B[Browser] -->|HTTPS| APP
    subgraph APP[Next.js application - one deployable]
        UI[App Router pages and components]
        API[Route Handlers]
        LOGIC[Server-side business logic]
        DB[Mongoose data access]
        UI --> API --> LOGIC --> DB
    end
    DB -->|MongoDB driver| MDB[(MongoDB - Atlas or transaction-capable deployment)]
    API -->|Resend API| EMAIL[Resend]
    API -->|Hosted checkout + callback| PAY[Payment provider - NOT SELECTED]
    GH[GitHub] -->|deploy| VERCEL[Vercel]
    VERCEL --> APP
```

External systems:

| System | Direction | Purpose |
|---|---|---|
| MongoDB | Bidirectional | Authoritative data; transactions protect allocation and confirmation |
| Resend | Outbound | Booking confirmation / ticket email |
| Payment provider (TBD) | Bidirectional | Hosted checkout, server-to-server callback, server-side verification |
| Vercel / GitHub | Inbound | Deployment from version control |

---

## 3. Proposed project organization

This is the **target** layout. Inspect the current repository before changing structure; the existing `client/` and `server/` starters are transitional (see section 8).

```text
src/
├── app/
│   ├── (public)/
│   ├── (auth)/
│   ├── (passenger)/
│   ├── (operator)/
│   ├── (admin)/
│   └── api/
├── components/
│   ├── ui/
│   ├── shared/
│   └── layouts/
├── features/
│   ├── auth/
│   ├── trains/
│   ├── stations/
│   ├── journeys/
│   ├── bookings/
│   ├── payments/
│   └── tickets/
├── server/
│   ├── modules/
│   ├── auth/
│   ├── database/
│   └── services/
├── lib/
├── hooks/
└── types/
```

Route-group meaning:

| Group | Contents |
|---|---|
| `(public)` | Landing/informational pages only (no search results; see A-02) |
| `(auth)` | Login and registration screens |
| `(passenger)` | Search, availability, booking, payment return, tickets, passenger dashboard |
| `(operator)` | Operator dashboard, assigned trains, journey scheduling, capacity, bookings |
| `(admin)` | Admin dashboard, users/roles, operators, trains, stations, journeys, all bookings/payments, activity |
| `api` | Route Handlers (server-side only) |

---

## 4. Module responsibilities

| Folder / module | Owns | Does **not** do |
|---|---|---|
| `features/auth` | Login/register forms, session-aware UI, role-aware navigation | Implement authentication logic itself; use Better Auth |
| `features/trains` | Train list/edit screens, operator assignment views | Decide booking availability |
| `features/stations` | Station list/edit screens | Manage journeys |
| `features/journeys` | Schedule/journey screens, search form and results, capacity editing | Allocate seats directly |
| `features/bookings` | Booking creation form, booking history, multi-seat selection | Confirm bookings without verified payment |
| `features/payments` | Checkout initiation UI, payment result screen | Trust browser return or callback data |
| `features/tickets` | Ticket display and QR code presentation | Issue tickets for unconfirmed bookings |
| `server/auth` | Better Auth configuration, role assignment, session helpers | Expose secrets or auth internals to client code |
| `server/modules` | Server-side business logic per bounded module (auth, trains, stations, journeys, bookings, payments, tickets, admin) | Be imported from client components |
| `server/database` | Mongoose connection and model definitions | Be imported outside the server |
| `server/services` | Resend email sending, payment provider adapter (once selected) | Contain UI code |
| `lib`, `hooks`, `types`, `components` | Shared utilities, client hooks, shared types, UI components | Contain database credentials or server-only logic |

---

## 5. Layer responsibilities

### Frontend

- Pages and layouts using the App Router.
- Reusable UI components from `components/ui` (shadcn/ui), `components/shared`, and `components/layouts`.
- Forms with React Hook Form + Zod; icons from Lucide React; Tailwind CSS styling.
- Calls backend APIs; never talks directly to MongoDB or a payment provider.

### Backend (Route Handlers)

- Request validation with Zod.
- Authentication (Better Auth) and authorization (RBAC + ownership checks) on every protected operation.
- Business logic: journey management, booking creation, payment verification, seat allocation, ticket issuance.
- Database operations through Mongoose models in `server/database`.

### Database

- MongoDB collections and Mongoose schemas.
- Validation, indexes, relationships via document references.
- Transactions and unique indexes are the final guarantee of the no-double-allocation invariant (see `database-design.md`).

---

## 6. Architectural rules (non-negotiable)

1. **One application.** No Express.js backend, no separate frontend repository, no worker, no Redis, no message broker.
2. **Server-only data access.** Mongoose models, MongoDB URIs, provider secrets, and business logic are never imported into client components.
3. **Deny by default.** Every protected page and Route Handler checks authentication, role, and (for Passenger) ownership.
4. **No holds.** No temporary reservation record, no hold expiry, no TTL job (BR-16).
5. **Transaction boundary.** Seat allocation and booking confirmation occur in one MongoDB transaction after payment verification.
6. **Idempotent callbacks.** Provider callback processing is safe to replay (BR-14).
7. **No excluded features.** No cancellation, refund, waitlist, classes, intermediate stops, or purchase limits.

---

## 7. Key flows (summary)

Full details are in `booking-payment-design.md`.

- **Search/availability:** Passenger → Route Handler → Mongoose read → journey list with unallocated seat count. Read-only; availability is informational until confirmation.
- **Booking + payment:** Passenger creates `AWAITING_PAYMENT` booking (no seats held) → server initiates hosted checkout → verified callback records payment → MongoDB transaction allocates all requested seats and confirms → ticket + Resend email.
- **Allocation failure:** transaction aborts, no seats allocated, payment stays recorded, booking flagged `PAYMENT_RECEIVED_ALLOCATION_FAILED`, manual refund handling required.

---

## 8. Current repository state and transition

At the time of this review the repository contains an untracked `client/` Next.js starter and an untracked `server/` Express starter, plus a root `package.json` with `cors`, `dotenv`, and `mongodb`. This predates the approved architecture and does **not** conform to it.

- This documentation task did **not** modify those folders or install dependencies.
- Moving to the target single-app `src/` layout is a separate, approval-gated implementation task.
- Until that consolidation happens, treat the active documentation as the specification and the starter folders as temporary scaffolding, not as the architecture.

---

## 9. Decision record (concise)

| ID | Decision | Status |
|---|---|---|
| AD-01 | Modular monolith in one Next.js application | Approved |
| AD-02 | MongoDB + Mongoose as the only database layer | Approved |
| AD-03 | Better Auth for authentication and sessions | Approved |
| AD-04 | RBAC with exactly three roles | Approved |
| AD-05 | Transactions + unique compound index for allocation | Approved (deployment must support transactions) |
| AD-06 | No seat holds, no cancellation/refund flows | Approved |
| AD-07 | Resend for email | Approved |
| AD-08 | Vercel deployment | Approved |
| AD-09 | Payment provider selection | **Pending** — must be Bangladesh-compatible; see A-05 |
| AD-10 | Testing framework choice | **Pending** — no dependency added by this review (A-07) |
