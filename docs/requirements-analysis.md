# Requirements Analysis — Railway Ticket Reservation System

| Field | Value |
|---|---|
| Document | Requirements Analysis (Users, Features, Scope) |
| Version | 1.0 |
| Date | 2026-11-30 |
| Status | Draft — for review |
| Owner | Architecture / Product |

---

## 1. Context & Assumptions

| Item | Assumption |
|---|---|
| Domain | IRCTC-style passenger rail: stations, trains, schedules, classes, quotas, waitlists/RAC, PNR |
| Deployment | Self-hosted/cloud, single operator at launch, INR pricing |
| Architecture | Greenfield, Node.js/TypeScript modular monolith; service seams kept for later split (Search / Inventory / Booking / Payment / Notification) |
| Delivery | Phased: MVP → operational → scale/optimization |
| Compliance | India DPDP Act, GST invoicing, WCAG 2.2 AA, PCI SAQ-A via hosted payment |

If any assumption is wrong (e.g., international/multi-operator, no quotas, different regulator), the feature and scope tables shift materially and must be revised.

---

## 2. User / Stakeholder Analysis

### 2.1 Actors and Their Needs

| Actor | Primary goal | Permissions | Pain points | What the system must give them |
|---|---|---|---|---|
| **Guest** | Explore schedules, fares, availability | Read-only search | Doesn't want to register before checking | Fast anonymous search, clear "login to book" CTA |
| **Passenger (registered)** | Search, book, cancel, track trips | Own bookings/passengers only | Seat unavailable, payment failures, unclear refunds | Reliable holds, transparent fare breakdown, instant confirmation |
| **Frequent commuter** | Repeat the same route quickly | Same as passenger + saved routes | Re-entering details every time | Saved passengers, saved routes, one-tap rebook |
| **Family / group traveller** | Book 4–6 adjoining seats | Same as passenger | Seats scattered across coaches | Same-coach preference, contiguous berth allocation |
| **Senior citizen / person with disability / child** | Concessions, accessible berths | Same + concession eligibility proof | Complex eligibility rules | Concession engine, lower-berth preference, document upload |
| **Booking agent / counter staff** | Book on behalf of passengers | Multi-passenger booking, commission ledger | Bulk entry, limit management | Agent dashboard, bulk import, per-agent quota/limits |
| **Station staff / conductor (TTE)** | Verify tickets, manage no-shows | Scan/verify, mark boarded | Poor connectivity on platform | Offline-capable QR scan, local cache, sync later |
| **Admin / back-office** | Manage trains, fares, quotas, refunds | Full config + overrides | Manual errors in schedules/fares | CRUD with validation, bulk upload, audit trail |
| **Security / compliance officer** | Detect fraud, prove auditability | Read audit logs, freeze accounts | Bot scalping, chargebacks | Rate limits, device fingerprinting, immutable audit log |
| **External: payment gateway** | Authorize/capture/refund | Webhook callbacks only | Idempotency, replayed callbacks | Idempotent webhook handler, signature verification |
| **External: email/SMS/push provider** | Deliver notifications | API callbacks | Bounce handling | Retry, DLQ, delivery status |
| **Indirect: regulator / auditor** | Data locality, financial reporting | Reporting exports | Evidence collection | GST reports, DPDP data-export/delete flows |

### 2.2 Key Personas

- **Priya, 28, daily commuter** — books the same route twice a week. Needs <30s booking, saved passengers, UPI.
- **Rajesh, 45, family traveller** — books 5 seats during Tatkal rush. Needs same coach, clear failure messaging, reliable refund.
- **Suresh, agent** — books 50–200 tickets/day. Needs bulk workflow, agent wallet/ledger, rate-limit exemption within policy.
- **Meena, TTE** — verifies 400 tickets on a platform with flaky network. Needs offline QR verification.

---

## 3. Feature Analysis (Functional Requirements)

Priority key: **M** = Must (MVP), **S** = Should (Phase 2), **C** = Could (Phase 3), **W** = Won't (this release).

| ID | Domain | Requirement | Actor | Pri | Acceptance signal |
|---|---|---|---|---|---|
| FR-01 | Identity | Register/login via email + mobile OTP; Google OAuth optional | Guest → Passenger | M | OTP verified, session issued, profile created |
| FR-02 | Identity | 2FA (TOTP) for agents/admin; optional for passengers | Agent/Admin | S | TOTP required for privileged roles |
| FR-03 | Identity | Saved passenger profiles (name, age, gender, ID, concessions) | Passenger | M | Reusable across bookings, validated |
| FR-04 | Identity | RBAC: passenger / agent / station / admin / security | All | M | Every endpoint denies by default, audited |
| FR-05 | Search | Station autocomplete + route lookup | Guest | M | <200ms p95, typo-tolerant |
| FR-06 | Search | Train search by origin/destination/date/class/quota | Guest | M | Returns schedule, fare, availability |
| FR-07 | Search | Fare breakdown (base, reservation, GST, concession, fees) | Guest | M | Sum equals payable amount exactly |
| FR-08 | Search | Seat/coach map with berth type (LB/MB/UB/SL) | Passenger | S | Live hold state reflected within 2s |
| FR-09 | Inventory | Segment-based seat inventory (A→B and B→C can coexist) | System | M | No double-booking on overlapping segments |
| FR-10 | Inventory | Quota handling (General, Tatkal, senior, ladies, etc.) | System | M | Configurable quota split, booked counts per quota |
| FR-11 | Inventory | Atomic seat hold with TTL + idempotency key | Passenger | M | No oversell under concurrency; hold expires |
| FR-12 | Inventory | RAC / waitlist with auto-promotion | Passenger | S | Promotion on cancellation, notification sent |
| FR-13 | Booking | Passenger details + berth/coach preferences | Passenger | M | Preferences applied where feasible |
| FR-14 | Booking | Add-ons: food, travel insurance | Passenger | C | Itemized in fare and invoice |
| FR-15 | Booking | Create booking, generate PNR + e-ticket PDF/QR | Passenger | M | Ticket downloadable, QR verifiable |
| FR-16 | Payment | UPI / card / netbanking via hosted PSP | Passenger | M | PCI scope stays out of our systems |
| FR-17 | Payment | Idempotent webhook, retry, reconciliation job | System | M | Duplicate callback never double-credits |
| FR-18 | Order | My bookings, status tracking, history, invoice download | Passenger | M | List/filter by date/status |
| FR-19 | Order | Cancellation + fee/refund rules engine | Passenger | M | Refund amount matches configured slab |
| FR-20 | Order | Partial cancellation of co-passengers | Passenger | S | Seats released, remainder ticket valid |
| FR-21 | Order | Date/train change (reschedule) | Passenger | S | Fare difference computed, old ticket voided |
| FR-22 | Order | Ticket transfer / nominee change | Passenger | C | Allowed only within policy window |
| FR-23 | Notification | Email/SMS/push for booking, payment, cancel, refund, promotion | All | M | Delivered within 60s, DLQ on failure |
| FR-24 | Operations | QR ticket verification + boarding mark | TTE | S | Offline scan queues and syncs |
| FR-25 | Admin | Train/schedule/fare/quota CRUD + bulk upload | Admin | M | Validation errors reported per row |
| FR-26 | Admin | Refund/dispute override with mandatory reason | Admin | S | Immutable audit entry |
| FR-27 | Support | Help centre + support ticket raising | Passenger | S | Ticket ID, SLA tracking |
| FR-28 | Platform | Rate limiting, CAPTCHA, bot scalping protection | Security | M | Tatkal burst absorbed, no single-user flood |
| FR-29 | Platform | Immutable audit log for PII access and money events | Security | M | Traceable by user, resource, timestamp |
| FR-30 | Platform | i18n + WCAG 2.2 AA, keyboard/SSR-friendly UI | All | S | Audit score ≥ 95 |
| FR-31 | Platform | Observability: structured logs, metrics, traces, alerts | Ops | M | p95/error rate/queue depth dashboards |

---

## 4. Scope Definition

### 4.1 In scope — Phase 1 (MVP)

- FR-01, 03–07, 09–11, 13–19, 23, 25, 28–29, 31
- Single operator, single country, English + one local language
- UPI + cards via hosted PSP; no wallet/multi-PSP routing
- General + one premium quota (e.g., Tatkal); no RAC in MVP
- Email + SMS notifications; no push
- Modular monolith; PostgreSQL + Redis + outbox/BullMQ

### 4.2 In scope — Phase 2 (operational maturity)

- FR-02, 08, 12, 20–21, 24, 26–27, 30
- RAC/waitlist with auto-promotion
- TTE offline verification app
- Full quota matrix, concessions, agent workflows
- Analytics/reporting, dispute handling

### 4.3 In scope — Phase 3 (scale/optimization)

- FR-14, 22, multi-PSP routing, i18n expansion
- Possible service split (Search + Inventory + Booking) behind the same API gateway
- Advanced fraud ML, dynamic pricing experiments

### 4.4 Explicitly out of scope

- Building a payment gateway or storing card data (PCI risk)
- Trip planning / multimodal routing (that is OpenTripPlanner territory, not reservation)
- Physical ticket printing hardware, kiosks, gate barriers
- International rail, multi-operator interlining, freight
- Loyalty program, coupons marketplace, social features
- Blockchain/NFT ticketing, resale marketplace
- Offline-first booking (only TTE verification is offline in Phase 2)

### 4.5 Scope boundaries / constraints

- **Hard constraint:** no oversell under concurrency — correctness beats throughput.
- **Hard constraint:** all money movements idempotent and auditable.
- **Soft constraint:** booking path p95 < 1s at 10× average load.
- **Dependency constraint:** PSP and notification providers are external SLAs; design for degradation.

---

## 5. Non-Functional Requirements

| Category | Target |
|---|---|
| Performance | Search p95 < 200 ms; availability p95 < 300 ms; booking p95 < 1 s; 500 bookings/s sustained, 10k concurrent attempts at quota open |
| Availability | 99.9% monthly; RPO < 5 min; RTO < 30 min |
| Security | OWASP ASVS L2; TLS 1.3 in transit; AES-256 at rest; PII masking in logs; RBAC deny-by-default; session rotation; CAPTCHA + rate limits; signed webhooks |
| Compliance | PCI SAQ-A (hosted fields only), DPDP data export/delete, GST-compliant invoices, audit retention ≥ 7 years |
| Scalability | Stateless API horizontally scalable; Redis atomic holds; partition inventory by `(train_id, travel_date)`; outbox → async workers |
| Reliability | Idempotency keys on all mutations; retries with backoff + DLQ; circuit breakers on PSP/notification |
| Observability | OpenTelemetry traces end-to-end; p95/error-rate/queue-depth/lock-contention alerts |
| Accessibility | WCAG 2.2 AA on all passenger-facing flows |

---

## 6. Core Use Cases (with Acceptance Criteria)

### UC-01 — Search & Book a Seat

1. Guest enters origin, destination, date, class → sees trains with fare and availability.
2. Logs in → places 5-minute hold on selected seat(s).
3. Enters passengers + preferences → sees final fare.
4. Pays via UPI → PSP callback → booking confirmed, PNR generated, ticket PDF + QR emailed/SMS'd.
5. **Failure paths:** hold expired → re-select; payment failed → booking `PAYMENT_FAILED`, seats released after TTL; duplicate callback → no-op.

### UC-02 — Cancellation & Refund

1. Passenger cancels → system computes refund per configured slab and time-to-departure.
2. Seats returned to inventory; waitlist auto-promotion triggered (Phase 2).
3. Refund initiated via PSP; webhook reconciles; notification sent.

### UC-03 — Concurrent Tatkal Rush

1. 10k users hit search → rate limiting + cached availability.
2. 500 simultaneously hold the same seat → exactly one wins via Redis atomic op + DB unique constraint.
3. Losers get "seat just taken, choose another" within 1s; no oversell, no 500s.

---

## 7. Domain Entities (Scope Anchor)

`User`, `PassengerProfile`, `Role/Permission`, `Station`, `Train`, `Schedule`, `RouteSegment`, `Coach`, `Seat/Berth`, `InventoryHold`, `Quota`, `FareRule`, `Booking`, `Ticket/PNR`, `Payment`, `Refund`, `Notification`, `AuditEvent`, `SupportTicket`.

These map directly to the architecture: **Inventory + Booking + Payment** are the high-contention core; **Search** is read-heavy and cacheable.

---

## 8. Open Questions to Resolve Before Freezing Scope

1. **Quota model** — exact quotas, Tatkal window, RAC rules, and concession policy?
2. **Operator model** — single operator, or multi-operator with agency relationships?
3. **Payment** — which PSP(s), and does the business require wallets/cash/counter payment?
4. **Agent economics** — commission, credit limits, and who can book for whom?
5. **Regulatory** — exact data-localization and retention obligations?
6. **Refund slabs** — who owns the rules (configurable by admin vs. hard-coded)?
7. **Availability truth** — is inventory authoritative per train/date/seat, or per segment/quota combination?

---

## 9. Next Deliverables (optional)

- Full user-story backlog with story points and sprint phasing
- Traceability matrix (FR → story → API endpoint → test)
- SRS/ADR pair for the inventory and payment subsystems
