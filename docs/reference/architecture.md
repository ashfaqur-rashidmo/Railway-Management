# System Architecture — Railway Ticket Reservation System

| Document control | |
|---|---|
| Project | Railway Ticket Reservation System |
| Document | System Architecture v1.0 |
| Date | 30 November 2026 |
| Status | Draft — for architecture review |
| Prepared by | Principal Software Architect |
| Inputs | `docs/project-charter.md`, `docs/srs.md`, `docs/domain-analysis.md` |
| Scope | Design only. No implementation code is included. |

> Business policy values that remain unresolved are tracked in the domain decision register (`docs/domain-analysis.md`, Section 11). This architecture makes those policies **configurable** and does not assume values.

---

# 1. Architectural Style

## 1.1 Chosen style: Modular Monolith with a separated presentation tier

The backend is a **single deployable application** organised into strongly bounded business modules. The frontend is a separate Next.js application that acts as the browser-facing tier and a thin backend-for-frontend (BFF). A separate worker process runs outbox and scheduled jobs from the same codebase.

This style is chosen over microservices because:

- The domain is highly transactional — booking, inventory, and payment must be consistent together.
- The team is small; distributed transactions would add failure modes without benefit at this scale.
- Module boundaries can be enforced in code and later promoted to services if a proven bottleneck appears.
- A single database transaction can protect the no-oversell invariant.

## 1.2 Style drivers

| Driver | Architectural response |
|---|---|
| No double-booking of a seat for overlapping segments | Atomic occupancy allocation in one module, guarded by Redis atomic operation and a database uniqueness constraint |
| Payment integrity | Server-side gateway validation; idempotent callback handling; outbox for side effects |
| Unresolved business policies | Fare and policy configuration owned by a dedicated module; no hard-coded slabs |
| Small team and fast delivery | One codebase, one CI pipeline, two/three deployables |
| Future growth | Module interfaces and events form natural service extraction seams |

## 1.3 Architectural principles

1. **The database is the source of truth; Redis is an accelerator.**
2. **A module owns its data.** No module reads or writes another module's tables.
3. **Synchronous calls for queries and commands; events for facts that have already happened.**
4. **Every money and inventory mutation is idempotent and auditable.**
5. **External providers are adapted behind interfaces; no provider types leak into the domain.**
6. **Correctness beats throughput on the booking path.**

---

# 2. System Context Diagram

```mermaid
flowchart LR
    subgraph Actors[Human Actors]
        P[Passenger]
        A[Administrator]
        F[Finance Officer]
        S[Support Agent]
    end

    subgraph System[System of Interest]
        RRS[Railway Ticket Reservation System]
    end

    subgraph External[External Systems]
        GW[SSLCommerz Payment Gateway]
        EM[Email Delivery Provider]
        OPS[Timetable Source / Operations Import]
        OBS[Observability Platform]
    end

    P -->|Search, book, pay, view ticket, cancel| RRS
    A -->|Maintain trains, stops, fares| RRS
    F -->|Reconcile payments, initiate refunds| RRS
    S -->|Look up bookings| RRS

    RRS -->|Create session, validate, refund| GW
    GW -->|IPN callback| RRS
    RRS -->|Transactional email| EM
    OPS -.->|Bulk timetable import| RRS
    RRS -.->|Logs, metrics, traces| OBS
```

**External system responsibilities**

| System | Interaction | Direction | Criticality |
|---|---|---|---|
| SSLCommerz | Session creation, order validation, refund initiation, IPN callbacks | Bidirectional | Critical — booking completion depends on it |
| Email provider | Booking and cancellation messages | Outbound | Important — degradable |
| Timetable source | Bulk schedule/reference-data import | Inbound | Important — MVP uses file import, not live feed |
| Observability platform | Logs, metrics, traces | Outbound | Operational |

---

# 3. Container / Component Architecture Diagram

## 3.1 Containers

```mermaid
flowchart TB
    U[Browser / Mobile Client] -->|HTTPS| FE

    subgraph FE_Container[Next.js Frontend + BFF]
        FE[Next.js App Router UI<br/>Tailwind + shadcn/ui]
        BFF[Server Routes / BFF<br/>Token handling, REST proxy]
        FE --> BFF
    end

    subgraph BE_Container[Express API - Modular Monolith]
        HTTP[HTTP Layer<br/>Controllers, OpenAPI, Middleware]
        APP[Application Layer<br/>Module Services + Orchestration]
        DOM[Domain Layer<br/>Entities, Value Objects, Rules]
        INF[Infrastructure Layer<br/>Prisma, Redis, Gateway, Email Adapters]
        HTTP --> APP
        APP --> DOM
        APP --> INF
    end

    BFF -->|REST over internal network| HTTP
    GW[SSLCommerz] -->|IPN| HTTP
    HTTP --> GW

    INF --> DB[(PostgreSQL)]
    INF --> RDS[(Redis)]

    subgraph Worker_Container[Worker Process - same codebase]
        OUT[Outbox Dispatcher]
        SCHED[Scheduled Jobs<br/>Hold expiry, reconciliation, retries]
    end

    OUT --> DB
    SCHED --> DB
    SCHED --> RDS
    OUT --> EM[Email Provider]
    SCHED --> GW
```

## 3.2 Backend module map

```mermaid
flowchart TB
    subgraph Edge[Edge Layer]
        CTRL[REST Controllers]
        MW[Middleware<br/>Auth, RBAC, Validation, Rate limit, Correlation ID, Error mapping]
        CTRL --> MW
    end

    subgraph BusinessModules[Business Modules]
        ID[Identity<br/>users, sessions, roles, passenger profiles]
        REF[Reference Data<br/>stations, trains, routes, stops, schedules, coaches, seats]
        FARE[Fare & Policy<br/>fare rules, charges, cancellation policy config]
        SEARCH[Search<br/>journey discovery, availability projection]
        INV[Inventory<br/>journey segments, seat occupancy, holds, allocation]
        BOOK[Booking<br/>booking lifecycle, PNR, fare snapshot]
        PAY[Payment<br/>gateway session, validation, payment state]
        CAN[Cancellation<br/>refund computation and initiation]
        NOT[Notification<br/>email templates and dispatch requests]
        ADMIN[Administration<br/>reference data maintenance, booking lookup, overrides]
        AUDIT[Audit & Reporting<br/>events, reconciliation, sales reports]
    end

    subgraph Shared[Shared Kernel]
        SK[Domain primitives<br/>JourneySegment, Money, DateRange, Result, Identifier]
        BUS[In-process Event Bus]
        OUTBOX[Transactional Outbox]
    end

    subgraph Infra[Infrastructure Adapters]
        PR[Prisma / PostgreSQL]
        RD[Redis Adapter]
        GA[SSLCommerz Adapter]
        EA[Email Adapter]
    end

    MW --> BusinessModules
    BusinessModules --> Shared
    BusinessModules --> Infra
```

**Rule:** arrows into a module are allowed only through its public application service. Direct imports of another module's internals are forbidden and enforced by automated dependency checks in CI.

---

# 4. Module Boundaries

## 4.1 Ownership and interface contract

| Module | Owns (conceptual data) | Public operations offered | Must not do |
|---|---|---|---|
| Identity | Users, sessions, roles, passenger profiles | register, login, logout, getProfile, managePassengerProfile | Read booking or payment data |
| Reference Data | Stations, trains, routes, route stops, schedules, coaches, seats | getStations, getSchedule, getRouteStops, create/update/deactivate reference data | Decide availability or fares |
| Fare & Policy | Fare rules, charge components, cancellation policy configuration | quoteFare, getRefundPolicy, getBookingWindow | Compute seat availability |
| Search | Read-only journey projections | searchJourneys, getJourneyDetail | Write inventory or bookings |
| Inventory | Journey segments, occupancy intervals, holds, seat blocks | checkAvailability, acquireSeat, releaseSeat, getOccupancy | Create bookings or touch payment data |
| Booking | Bookings, PNRs, reservation lines, fare snapshots | createBooking, getBooking, confirmBooking, markFailed, expire | Call the payment gateway directly |
| Payment | Payment attempts, gateway references, validation records | initiatePayment, handleCallback, getPaymentStatus | Decide refund amounts |
| Cancellation | Cancellation records, refund records | requestCancellation, getRefundStatus | Release seats directly — must call Inventory |
| Notification | Message templates, delivery records | enqueueNotification | Contain business rules |
| Administration | Admin-specific views and override records | maintainReferenceData, lookupBooking, applyOverride | Bypass audit |
| Audit & Reporting | Audit events, reconciliation records, reports | recordAudit, reconcile, getSalesReport | Modify business state |

## 4.2 Boundary enforcement rules

1. **Public interface per module:** one application service plus documented commands/queries. Controllers never reach into domain internals.
2. **No cross-module persistence access:** a module may only use Prisma models it owns. Cross-module reads go through the owning module's public query.
3. **Events express facts:** `BookingConfirmed`, `ReservationReleased`, `RefundRequested` are immutable facts published after a local transaction commits.
4. **Orchestration lives at the application layer:** a use-case coordinator composes modules for flows such as "create booking and initiate payment"; modules remain unaware of the full flow.
5. **Shared kernel is small:** only value objects and generic types. It must not accumulate business rules.
6. **Dependency direction:** Controllers → Application → Domain ← Infrastructure (ports and adapters). Infrastructure implements interfaces defined by the domain/application layers.
7. **Tooling enforcement:** CI runs dependency-boundary checks so forbidden imports fail the build.

## 4.3 Module extraction seams

If a module becomes a bottleneck, extraction order is:

1. **Search** (read-heavy, cacheable, no writes)
2. **Notification** (isolated side effects)
3. **Payment** (external I/O and callback load)

Inventory and Booking stay together until there is evidence that separating them is safe and necessary — their consistency requirement is too strong to distribute prematurely.

---

# 5. Communication Between Components

## 5.1 Communication matrix

| From | To | Mechanism | Rationale |
|---|---|---|---|
| Browser | Next.js BFF | HTTPS JSON | Single origin for the client; token handling server-side |
| Next.js BFF | Express API | REST over private network | Contract-first API, independently deployable backend |
| SSLCommerz | Express API | IPN POST (server-to-server) | No user session exists at callback time |
| Express API | SSLCommerz | HTTPS form POST / GET | Session creation, validation, refund |
| Module → Module | Same process | Typed in-process calls via public services | Low latency, single transaction boundary where needed |
| Module → Anyone | In-process event bus | Domain events published post-commit | Decoupling without distributed transactions |
| Worker | PostgreSQL / Redis | Prisma / Redis client | Outbox dispatch, expiry, reconciliation |
| Worker | Email / Gateway | Adapter interfaces | Retryable side effects |

## 5.2 Synchronous vs asynchronous

- **Synchronous:** queries, availability checks, booking creation, payment initiation.
- **Asynchronous:** email, notifications, reconciliation, hold expiry, retry of failed external calls.
- **Never asynchronous:** the decision that a seat is allocated to a booking. It must be confirmed before the command returns.

## 5.3 Integration events and the outbox

Any state change that must trigger an external side effect writes an outbox record **in the same database transaction** as the business change. The worker reads unpublished outbox records, dispatches them, and marks them published. Failures retry with backoff and land in a dead-letter queue after a configured limit.

This avoids the dual-write problem: it is impossible to confirm a booking without a durable record that an email must be sent.

## 5.4 Concurrency control protocol

1. Redis performs an atomic check-and-set of a short-lived hold for the seat and journey segment.
2. PostgreSQL enforces a uniqueness constraint on the seat's occupancy for a dated journey and segment, making the database the final authority.
3. A losing request receives a conflict result and is offered alternative seats.
4. A fencing token from the hold is carried into the booking command so a stale hold cannot confirm a seat after expiry.

---

# 6. Major Request-Flow Diagrams

## 6.1 Search and seat availability

```mermaid
sequenceDiagram
    actor U as Passenger
    participant FE as Next.js UI/BFF
    participant API as Express API
    participant SE as Search Module
    participant IV as Inventory Module
    participant FA as Fare & Policy
    participant PG as PostgreSQL
    participant RD as Redis

    U->>FE: Origin, destination, travel date
    FE->>API: GET /api/journeys?from=&to=&date=
    API->>SE: searchJourneys(query)
    SE->>PG: Read active schedules and ordered stops
    SE->>IV: getAvailability(journey, date, class)
    IV->>RD: Read cached occupancy snapshot (optional)
    IV->>PG: Read active occupancy intervals (authoritative)
    IV-->>SE: Available seats / count
    SE->>FA: quoteFare(journey, class)
    FA-->>SE: Fare components
    SE-->>API: Journey results
    API-->>FE: 200 JSON
    FE-->>U: Results with times, fare, availability
```

## 6.2 Booking creation and payment initiation

```mermaid
sequenceDiagram
    actor U as Passenger
    participant FE as Next.js UI/BFF
    participant API as Express API
    participant OR as Use-case Coordinator
    participant IV as Inventory Module
    participant BK as Booking Module
    participant PY as Payment Module
    participant PG as PostgreSQL
    participant RD as Redis
    participant GW as SSLCommerz

    U->>FE: Select seat and confirm
    FE->>API: POST /api/bookings (Idempotency-Key)
    API->>OR: createBooking(command)
    OR->>IV: acquireSeat(journey, date, segment, seat, hold)
    IV->>RD: Atomic check-and-set hold
    IV->>PG: Insert occupancy reservation with uniqueness guard
    IV-->>OR: Reservation + fencing token
    OR->>BK: createBooking(reservation, fare snapshot, passenger)
    BK->>PG: Insert booking with PNR in PENDING state
    BK-->>OR: Booking
    OR-->>API: 201 Created
    API-->>FE: Booking id
    FE->>API: POST /api/bookings/:id/payment
    API->>PY: initiatePayment(booking)
    PY->>PG: Insert payment attempt and unique tran_id
    PY->>GW: Create session (server-side credentials)
    GW-->>PY: GatewayPageURL + session key
    PY-->>FE: Redirect URL
    FE-->>U: Redirect to hosted payment page
```

## 6.3 Payment callback, validation, and confirmation

```mermaid
sequenceDiagram
    participant GW as SSLCommerz
    participant API as Express API
    participant PY as Payment Module
    participant BK as Booking Module
    participant IV as Inventory Module
    participant EB as Event Bus / Outbox
    participant PG as PostgreSQL

    GW->>API: POST /api/payments/ipn (tran_id, val_id, amount, status)
    API->>API: Verify callback shape and source controls
    API->>PY: handleCallback(payload)
    PY->>GW: Order Validation API (val_id)
    GW-->>PY: status, amount, currency, tran_id
    PY->>PY: Match tran_id, amount, currency; check val_id idempotency
    alt Valid and not previously applied
        PY->>PG: TX: mark payment validated
        PY->>BK: confirmBooking(bookingId)
        BK->>PG: Same TX: booking CONFIRMED
        BK->>IV: Promote hold to permanent reservation
        BK->>EB: Publish BookingConfirmed
        EB->>PG: Write outbox record in same TX
        PY-->>API: 200 OK
    else Duplicate validation reference
        PY-->>API: 200 OK (no state change)
    else Amount or currency mismatch
        PY->>PG: Record security alert; booking remains PENDING
        PY-->>API: 200 OK with alert recorded
    end
```

## 6.4 Cancellation and refund

```mermaid
sequenceDiagram
    actor U as Passenger
    participant FE as Next.js UI/BFF
    participant API as Express API
    participant CN as Cancellation Module
    participant FA as Fare & Policy
    participant IV as Inventory Module
    participant PY as Payment Module
    participant GW as SSLCommerz
    participant PG as PostgreSQL
    participant EB as Event Bus / Outbox

    U->>FE: Request cancellation
    FE->>API: POST /api/bookings/:id/cancel
    API->>CN: requestCancellation(bookingId, actor)
    CN->>PG: Load booking, payment, and occupancy
    CN->>FA: getRefundPolicy(booking, timeBeforeDeparture)
    FA-->>CN: Refund components
    CN->>CN: Check eligibility and compute refund
    CN->>PG: TX: booking CANCELLED + refund record + audit event
    CN->>IV: releaseOccupancy(reservationId)
    IV->>PG: Release only the legs the reservation occupied
    CN->>PY: initiateRefund(refund)
    PY->>GW: Refund API
    GW-->>PY: Refund reference / status
    PY->>PG: Store refund status
    CN->>EB: Publish CancellationCompleted
    EB->>PG: Outbox record for notification
    CN-->>API: 200 Refund requested
    API-->>FE: Status
```

## 6.5 Booking state model

```mermaid
stateDiagram-v2
    [*] --> Held
    Held --> PendingPayment: Booking created
    Held --> Expired: Hold TTL elapsed
    PendingPayment --> Confirmed: Validated payment
    PendingPayment --> Failed: Payment failed or cancelled at gateway
    Confirmed --> Cancelled: Passenger or operator cancellation
    Cancelled --> RefundPending: Refund initiated
    RefundPending --> Refunded: Gateway confirms refund
    Failed --> [*]
    Expired --> [*]
    Refunded --> [*]
```

---

# 7. External Integrations

## 7.1 Integration inventory

| Integration | Pattern | Adapter location | Failure strategy |
|---|---|---|---|
| SSLCommerz session | Synchronous REST call | Payment module → Gateway adapter | Return payment-unavailable error; booking stays pending |
| SSLCommerz IPN | Inbound webhook | Public callback endpoint → Payment module | Acknowledge, validate, log, reconcile |
| SSLCommerz validation | Synchronous REST call | Payment module → Gateway adapter | Retry with backoff; leave booking pending |
| SSLCommerz refund | Synchronous REST call | Payment module → Gateway adapter | Record failed refund, retry, manual fallback |
| Email provider | Asynchronous via outbox | Worker → Email adapter | Retry, dead-letter, admin replay |
| Timetable import | Batch file/API import | Admin module → Reference Data module | Per-row validation and error report |
| Observability | Telemetry export | All containers → OTel collector | Non-blocking; never fail a business request |

## 7.2 Anti-corruption layer

Gateway-specific fields (`val_id`, `tran_id`, `verify_key`, IPN statuses) are translated into domain-neutral concepts at the adapter boundary. Domain modules never depend on gateway terminology or payload shapes. Changing providers therefore requires replacing one adapter, not changing the domain.

## 7.3 Callback reachability

The IPN endpoint must be publicly reachable by SSLCommerz and must not require a user session. It is exposed through the reverse proxy with strict rate limiting, payload-size limits, and gateway validation before any state change. The main REST API is reachable only from the frontend's server runtime and internal networks.

---

# 8. Authentication and Authorization Boundaries

## 8.1 Trust boundaries

```mermaid
flowchart LR
    B[Browser] -->|HTTPS| FE[Next.js BFF]
    FE -->|Internal REST + service token| API[Express API]
    API -->|Server-side credentials| GW[SSLCommerz]
    GW -->|Untrusted public callback| API
    API -->|Trusted internal| DB[(PostgreSQL)]
```

| Boundary | Authentication method | Authorization rule |
|---|---|---|
| Browser → BFF | Session cookie (httpOnly, Secure, SameSite) | CSRF protection on state-changing routes |
| BFF → API | Service credential; user context forwarded as signed claims | API validates signature and expiry |
| User → business operation | JWT-equivalent signed claims with roles | RBAC plus ownership checks |
| IPN → API | Gateway-origin controls + mandatory gateway validation | No session; callback may only mutate payment/booking state |
| Worker → providers | Provider API credentials from secret store | Least privilege per provider |

## 8.2 Authorization rules

1. **Deny by default:** every protected endpoint requires an explicit permission.
2. **Ownership before access:** a passenger can read/cancel only their own bookings; ownership is checked in the domain module, not only in the UI.
3. **Separation of duties:** reference-data maintenance, refund initiation, and audit access are distinct roles.
4. **Admin overrides:** require a reason and emit an audit event.
5. **Callback isolation:** the IPN endpoint cannot read arbitrary bookings or initiate refunds; it only processes the transaction it was given.

## 8.3 Token and session policy

- Short-lived access claims; longer-lived refresh mechanism with rotation.
- Tokens never stored in browser local storage; held in httpOnly cookies by the BFF.
- Session invalidation on logout and on role change.
- Credentials and secrets injected at runtime; never present in images or source.

---

# 9. Error Handling

## 9.1 Error taxonomy

| Category | Example | HTTP mapping | Handling |
|---|---|---|---|
| Validation error | Invalid date, reversed origin/destination | 400 | Reject with field-level detail |
| Authentication error | Missing/expired credentials | 401 | Redirect to login |
| Authorization error | Wrong role, foreign booking | 403 / neutral 404 | Log and deny |
| Not found | Unknown PNR | 404 | Neutral response, no enumeration |
| Conflict | Seat taken, stale hold | 409 | Return current availability so user can retry |
| Domain rule violation | Cancellation outside policy window | 422 | Explain rule and current state |
| Rate limited | Excessive search/book attempts | 429 | Retry-after header |
| External service failure | Gateway or email unavailable | 502 / 503 | Degrade gracefully, no corrupt state |
| Idempotent replay | Duplicate IPN or retry key | 200 / 204 | No state change |
| Internal error | Unexpected fault | 500 | Correlation ID logged, generic client message |

## 9.2 Design rules

1. Expected business failures are returned as a typed result from domain services, not thrown as exceptions.
2. Exceptions are reserved for programming errors and infrastructure faults.
3. A global error handler maps errors to a stable response shape containing: `code`, `message`, `correlationId`, and optional field details.
4. Stack traces, SQL, and gateway credentials are never exposed to clients.
5. Every error at the API boundary is logged with the correlation ID propagated from the edge middleware.
6. Outbox failures retry with exponential backoff and jitter; exhausted messages go to a dead-letter queue with an admin replay path.
7. Payment callbacks always return a non-error HTTP status to the gateway after recording the problem internally; retrying a callback blindly must not duplicate state.
8. A reconciliation job flags bookings stuck in a pending state beyond the configured timeout.

---

# 10. Scalability Considerations

## 10.1 Current posture

- API and worker processes are **stateless** and can be scaled horizontally.
- Redis holds short-lived state only; losing Redis must not lose confirmed bookings.
- PostgreSQL is the authoritative store; all correctness invariants are enforced there.
- Next.js instances are stateless and can be scaled behind a load balancer.

## 10.2 Hot spots and mitigations

| Hot spot | Mitigation |
|---|---|
| Seat contention during quota opening | Redis atomic hold + DB uniqueness constraint; short holds; immediate conflict feedback |
| Search during peak | Cached availability snapshots with short TTL; invalidation on booking/cancellation events |
| Callback bursts | Idempotent handler, rate limiting, queue-based side effects, backpressure |
| Email spikes | Outbox + worker scaling by queue depth |
| Database connections | Pooler in front of PostgreSQL; bounded pool per instance |
| Growing booking table | Partition by journey date and train (introduced when volume justifies it) |
| Read-heavy reporting | Read replica; reporting isolated from the write path |

## 10.3 Scaling order

1. Scale API and frontend instances horizontally.
2. Scale workers independently by queue depth.
3. Add read replicas and caching for search/reporting.
4. Partition high-volume tables.
5. Extract Search, then Notification, then Payment into separate services **only if** measurement justifies it.

## 10.4 Observability as a scaling tool

Metrics must include availability-cache hit rate, seat contention/conflict rate, hold expiry rate, callback latency, outbox lag, and payment validation failures. These signals determine whether scaling or a design change is needed.

---

# 11. Deployment Architecture

## 11.1 Deployment diagram

```mermaid
flowchart TB
    GH[GitHub Actions] -->|Build, test, push images| REG[Container Registry]
    REG --> FEI[Frontend Image]
    REG --> APII[API Image]
    REG --> WI[Worker Image]

    subgraph Prod[Production Environment]
        LB[Load Balancer + TLS Termination<br/>WAF + Rate Limiting]
        FE1[Next.js Instance]
        FE2[Next.js Instance]
        API1[Express API Instance]
        API2[Express API Instance]
        WK[Worker Instance]
        PGM[(PostgreSQL Primary)]
        PGR[(PostgreSQL Replica - optional)]
        RDC[(Redis)]
        OBS[Log / Metric / Trace Collector]
    end

    LB --> FE1
    LB --> FE2
    FE1 --> API1
    FE2 --> API2
    API1 --> PGM
    API2 --> PGM
    API1 --> RDC
    API2 --> RDC
    WK --> PGM
    WK --> RDC
    API1 -.-> OBS
    API2 -.-> OBS
    WK -.-> OBS
    FEI --> FE1
    FEI --> FE2
    APII --> API1
    APII --> API2
    WI --> WK
    PGM -.->|Replication| PGR
```

## 11.2 Environments

| Environment | Purpose | Data |
|---|---|---|
| Local | Developer workflow via Docker Compose | Seed/reference data |
| CI | Automated tests and contract verification | Ephemeral database and Redis |
| Staging | UAT, gateway sandbox, integration testing | Sanitised data |
| Production | Live traffic | Real data, PITR backups |

## 11.3 CI/CD pipeline

```mermaid
flowchart LR
    A[Push / PR] --> B[Install + Typecheck + Lint]
    B --> C[Vitest Unit + Module Tests]
    C --> D[Integration Tests<br/>Postgres + Redis containers]
    D --> E[OpenAPI Contract Check]
    E --> F[Playwright E2E on Staging]
    F --> G[Build Docker Images]
    G --> H[Push to Registry]
    H --> I[Run Backward-compatible Migrations]
    I --> J[Rolling Deploy + Health Checks]
    J --> K[Smoke Tests + Monitor]
```

## 11.4 Release practices

- **Migrations:** expand → migrate → contract; migrations run as a separate pre-deploy job.
- **Zero downtime:** rolling deployment with readiness and liveness probes; graceful shutdown drains in-flight requests.
- **Secrets:** supplied by the platform secret manager or CI secrets; never baked into images.
- **Rollback:** previous image tag redeployed; database changes designed to be backward-compatible.
- **Backup:** automated backups with point-in-time recovery; restore rehearsed before go-live.
- **Health:** separate readiness (dependencies healthy) and liveness (process healthy) endpoints.

## 11.5 Local development topology

Docker Compose provides: Next.js, Express API, worker, PostgreSQL, Redis, and a local mail catcher. The same service definitions used locally are reused in CI via test containers, reducing environment drift.

---

# 12. Architecture Decision Records

## ADR-001 — Use a modular monolith for the backend

- **Status:** Proposed
- **Context:** The booking, inventory, and payment flows require strong consistency. The team is small, and the domain is still evolving with unresolved policy decisions.
- **Decision:** Build one backend deployable with enforced module boundaries and an in-process event bus; defer service extraction.
- **Consequences:** Simpler transactions and deployment; module discipline must be enforced by tooling; the whole monolith scales as a unit.
- **Alternatives:** Microservices from day one (rejected — distributed consistency cost); unstructured monolith (rejected — no extraction path).

## ADR-002 — Separate Next.js frontend from the Express API

- **Status:** Proposed
- **Context:** The UI needs rapid iteration and server rendering; the API must remain independently scalable and contract-stable.
- **Decision:** Two deployables. Next.js provides the UI and a thin BFF; Express exposes REST with OpenAPI.
- **Consequences:** Clear contract and independent scaling; adds network hop and CORS/session design work. Tokens stay server-side in the BFF.
- **Alternatives:** Single Next.js app with route handlers (rejected — couples UI and domain deployment; less suitable for the proposed Express stack).

## ADR-003 — PostgreSQL as the single source of truth

- **Status:** Proposed
- **Context:** Inventory overlap rules and money events need transactional integrity and constraints.
- **Decision:** PostgreSQL stores all authoritative business state; invariants enforced by constraints and transactions.
- **Consequences:** Strong correctness; careful migration discipline required.
- **Alternatives:** Document store (rejected — weaker constraint enforcement); SQLite (rejected for production — concurrency and deployment limits).

## ADR-004 — Redis for holds and cache only

- **Status:** Proposed
- **Context:** Seat contention is high and short-lived; availability reads are frequent.
- **Decision:** Redis holds atomic seat locks, short-lived availability snapshots, rate-limit counters, and idempotency markers. No confirmed business state lives only in Redis.
- **Consequences:** Fast contention handling; Redis loss must never lose confirmed bookings. Database constraints remain the final authority.
- **Alternatives:** Database-only locking (higher contention); Redis as primary store (unacceptable durability risk).

## ADR-005 — Journey-segment occupancy model

- **Status:** Proposed
- **Context:** A physical seat may carry several passengers on different legs of one dated journey.
- **Decision:** Represent a journey as a half-open stop-sequence interval `[origin, destination)`; two reservations conflict if their intervals share a leg. Boundary sharing at a stop is allowed unless a turnover rule says otherwise.
- **Consequences:** Enables multiple ticket sales per seat per day; requires precise stop-sequence data; turnover and delay policies are external decisions (DBR-10, DBR-11, DBR-12).
- **Alternatives:** One seat per whole train (rejected — under-utilises capacity).

## ADR-006 — Prisma with module-owned models

- **Status:** Proposed
- **Context:** Type safety and migration management are needed across many domain entities.
- **Decision:** Use Prisma, but treat model access as module-owned. Cross-module reads use public queries; no module queries another module's tables.
- **Consequences:** Fast, type-safe persistence; requires discipline to avoid a single global client becoming a shared backdoor.
- **Alternatives:** Raw SQL repositories (more boilerplate); per-service databases (premature).

## ADR-007 — Contract-first REST with OpenAPI

- **Status:** Proposed
- **Context:** Frontend and backend are separate deployables; contract drift is a risk.
- **Decision:** Define REST contracts in OpenAPI, generate types for the frontend, and validate requests at the API boundary.
- **Consequences:** Safer integration and documentation; contract changes require versioning discipline.
- **Alternatives:** GraphQL (rejected — unnecessary flexibility for this domain); RPC coupling (rejected).

## ADR-008 — Hosted payment redirect with server-side validation

- **Status:** Proposed
- **Context:** Card data must not touch our systems; callbacks are untrusted.
- **Decision:** Redirect to SSLCommerz hosted checkout; validate every transaction via the validation API; never trust browser return pages or IPN alone.
- **Consequences:** Reduced PCI scope and strong payment integrity; depends on gateway availability and public callback reachability.
- **Alternatives:** Easy-checkout embed (more frontend coupling); direct card handling (unacceptable PCI scope).

## ADR-009 — Transactional outbox for side effects

- **Status:** Proposed
- **Context:** Confirming a booking and sending a notification are two systems; dual writes can lose messages.
- **Decision:** Write outbox records in the same transaction as business state; a worker dispatches them with retries and a dead-letter queue.
- **Consequences:** Reliable side effects and decoupling; adds worker operational complexity and eventual delivery.
- **Alternatives:** Direct provider calls inside requests (fragile); no notifications (product loss).

## ADR-010 — Idempotency keys and unique validation references

- **Status:** Proposed
- **Context:** Gateway callbacks and client retries can be duplicated or reordered.
- **Decision:** Require idempotency keys on mutating client commands; store gateway validation references with a uniqueness constraint; duplicate replays return success with no state change.
- **Consequences:** No double booking or double payment; clients must generate stable keys.
- **Alternatives:** Retry-safe assumptions (rejected — demonstrably unsafe).

## ADR-011 — JWT-style claims with RBAC and ownership checks

- **Status:** Proposed
- **Context:** Multiple roles and strict per-passenger data isolation are required.
- **Decision:** Signed short-lived claims with roles; BFF holds tokens in httpOnly cookies; ownership enforced in domain modules; callback endpoint exempt from session auth but validated with the gateway.
- **Consequences:** Clear trust boundaries; requires careful cookie/CSRF handling.
- **Alternatives:** Server-side sessions only (more state); no roles (insecure).

## ADR-012 — Typed error results and a global error mapper

- **Status:** Proposed
- **Context:** Business failures are normal events, not exceptions.
- **Decision:** Domain services return typed results for expected failures; a single middleware maps errors to stable client responses with correlation IDs.
- **Consequences:** Predictable API behaviour and better testing; requires consistent use across modules.
- **Alternatives:** Exception-driven control flow (harder to reason about and test).

## ADR-013 — Vitest + Playwright testing strategy

- **Status:** Proposed
- **Context:** Need fast feedback and confidence on critical booking paths.
- **Decision:** Vitest for unit/module tests; integration tests with real PostgreSQL and Redis containers; Playwright for end-to-end journeys including sandbox payment in staging.
- **Consequences:** Strong coverage of invariants; E2E suite is slower and must be kept focused.
- **Alternatives:** Only unit tests (misses integration faults); only E2E (slow and flaky).

## ADR-014 — Docker and GitHub Actions

- **Status:** Proposed
- **Context:** Consistent local, CI, and production environments with a small team.
- **Decision:** Multi-stage Docker images for frontend, API, and worker; Compose for local development; GitHub Actions for test, build, migration, and rolling deployment.
- **Consequences:** Reproducible environments and repeatable releases; requires pipeline maintenance.
- **Alternatives:** Manual deployment (error-prone); platform-specific buildpacks (less control).

## ADR-015 — Tailwind CSS and shadcn/ui

- **Status:** Proposed
- **Context:** Need consistent, accessible UI components delivered quickly.
- **Decision:** Tailwind for styling and shadcn/ui as the component library, with accessibility checks in CI.
- **Consequences:** Fast UI development and consistent design; component upgrades must be managed.
- **Alternatives:** Building a design system from scratch (slower).

## ADR-016 — Defer service extraction until measured

- **Status:** Proposed
- **Context:** Microservices are often adopted prematurely.
- **Decision:** Keep all modules in one deployable; define explicit extraction seams and thresholds (e.g., sustained search load, callback volume) that trigger the ADR-003/ADR-004 review.
- **Consequences:** Avoids premature complexity; requires discipline to keep modules genuinely decoupled.
- **Alternatives:** Extract on intuition (high migration cost).

## ADR-017 — Configuration-driven business policies

- **Status:** Proposed
- **Context:** The domain analysis lists unresolved fares, cancellation slabs, holds, quotas, and booking-window rules.
- **Decision:** Fare components, cancellation policy, and availability constraints are configuration owned by Fare & Policy and Reference Data modules; no policy values are hard-coded in application logic.
- **Consequences:** Policy decisions can be supplied by business owners without redeployment; requires validation and versioning of configuration and audit of changes.
- **Alternatives:** Hard-coded rules (blocks progress while DBR decisions are open).

---

# 13. Architecture Governance

| Forum | Responsibility |
|---|---|
| Architecture review | Approve ADRs and module-boundary changes |
| Design review | Approve changes to concurrency, payment, and inventory design |
| Security review | Approve auth boundaries, callback handling, and data protection |
| Operations review | Approve deployment, backup, and observability readiness |

Any change to ADR-003, ADR-004, ADR-005, ADR-008, or ADR-010 requires a superseding ADR and explicit sign-off, because these protect the core correctness guarantees.

---

**Approval**

| Role | Name | Signature | Date |
|---|---|---|---|
| Principal Architect | | | |
| Engineering Lead | | | |
| Security Representative | | | |
| Operations Representative | | | |

*End of architecture document.*
