# User Story Backlog & Sprint Phasing — Railway Ticket Reservation System

| Field | Value |
|---|---|
| Document | User Story Backlog |
| Version | 1.0 |
| Date | 2026-11-30 |
| Status | Draft — for review |
| Source | `docs/requirements-analysis.md` (FR-01 … FR-31) |

---

## 1. Estimation & Planning Assumptions

| Item | Value |
|---|---|
| Story points | Fibonacci: 1, 2, 3, 5, 8, 13, 21. Points = complexity + uncertainty + test burden, **not hours** |
| Team | 2 backend, 1 full-stack/frontend, 1 QA, 0.5 DevOps/Tech lead (≈3.5 FTE) |
| Sprint length | 2 weeks |
| Planned velocity | ~28–32 points/sprint after Sprint 1 calibration |
| Sprint 1 | Calibration sprint — velocity may be lower; re-plan afterwards |
| Buffer | ~20% of each release reserved for bugs, UAT fixes, and unplanned compliance work |

**Priority:** **M** = Must (MVP), **S** = Should (Phase 2), **C** = Could (Phase 3).

---

## 2. Epic Map

| Epic | Name | FR coverage |
|---|---|---|
| E0 | Foundation & Platform | FR-28…FR-31 |
| E1 | Identity & Access | FR-01…FR-04 |
| E2 | Search & Discovery | FR-05…FR-08 |
| E3 | Inventory & Seat Allocation | FR-09…FR-12 |
| E4 | Booking & Checkout | FR-13…FR-15 |
| E5 | Payments & Reconciliation | FR-16…FR-17 |
| E6 | Order Management | FR-18…FR-22 |
| E7 | Notifications | FR-23 |
| E8 | TTE Operations | FR-24 |
| E9 | Admin & Back-office | FR-25…FR-26 |
| E10 | Support | FR-27 |

---

## 3. Backlog by Epic

### E0 — Foundation & Platform

| ID | Story | Pts | Pri | Sprint | Depends on |
|---|---|---|---|---|---|
| US-000 | As a developer, I want the monolith scaffolded with NestJS + TypeScript + Prisma + PostgreSQL + Redis, so that all teams build on one baseline | 8 | M | 0 | — |
| US-001 | As a developer, I want versioned DB migrations and the core domain schema, so that schema changes are repeatable and reviewable | 8 | M | 0 | US-000 |
| US-1105 | As an engineer, I want Docker Compose + CI/CD (lint, typecheck, unit, integration, build) and dev/staging environments, so that changes are deployable | 8 | M | 0 | US-000 |
| US-1103 | As an ops engineer, I want structured logs, metrics, traces and alert rules, so that production issues are diagnosable | 8 | M | 1 | US-1105 |
| US-1101 | As a security officer, I want rate limiting, CAPTCHA and scalping protection on search/booking endpoints, so that quota openings are not flooded | 8 | M | 7 | US-201, US-303 |
| US-1102 | As a security officer, I want an immutable audit log for PII reads and all money events, so that regulators and disputes can be investigated | 8 | M | 7 | US-104, US-502 |
| US-1104 | As a passenger, I want i18n and WCAG 2.2 AA-compliant screens, so that I can use the system in my language and with assistive tech | 8 | S | 12 | E1–E6 |
| US-0050 | As an engineer, I want load tests (k6) for Tatkal-rush concurrency scenarios, so that the no-oversell guarantee is proven | 5 | M | 7 | US-303, US-502 |

### E1 — Identity & Access

| ID | Story | Pts | Pri | Sprint | Depends on |
|---|---|---|---|---|---|
| US-101 | As a guest, I want to register and log in with email + mobile OTP, so that I can book tickets | 5 | M | 1 | US-001 |
| US-102 | As a user, I want logout, access-token refresh and token rotation, so that my session is secure and I stay signed in | 5 | M | 1 | US-101 |
| US-103 | As a passenger, I want to save and manage passenger profiles (name, age, gender, ID, concession proof), so that I can reuse them when booking | 5 | M | 1 | US-101 |
| US-104 | As an admin, I want RBAC with roles (passenger, agent, station, admin, security) and deny-by-default endpoints, so that users can only do what their role permits | 5 | M | 1 | US-101 |
| US-105 | As a user, I want Google OAuth sign-in, so that I don't need another password | 3 | S | 9 | US-101 |

### E2 — Search & Discovery

| ID | Story | Pts | Pri | Sprint | Depends on |
|---|---|---|---|---|---|
| US-201 | As a guest, I want station autocomplete with typo tolerance, so that I can find stations quickly | 3 | M | 1 | US-001 |
| US-202 | As a guest, I want to search trains by origin, destination, date, class and quota, so that I can pick a suitable journey | 8 | M | 2 | US-201, US-301 |
| US-203 | As a guest, I want a transparent fare breakdown (base, reservation, GST, concession, fees), so that I know the exact payable amount | 8 | M | 2 | US-202 |
| US-204 | As a guest, I want availability per class and quota, so that I know whether I can book | 5 | M | 2 | US-302 |
| US-205 | As a passenger, I want a live coach/seat map with berth type (LB/MB/UB/SL), so that I can choose my berth preference | 8 | S | 9 | US-303 |

### E3 — Inventory & Seat Allocation

| ID | Story | Pts | Pri | Sprint | Depends on |
|---|---|---|---|---|---|
| US-301 | As the system, I want a segment-based inventory model (A→B and B→C may coexist) with seeded trains/coaches/seats, so that overlapping journeys never double-sell a berth | 8 | M | 3 | US-001 |
| US-302 | As the system, I want configurable quotas (General + Tatkal at MVP) with per-quota counts, so that capacity is split correctly | 8 | M | 3 | US-301 |
| US-303 | As a passenger, I want an atomic, idempotent seat hold with a 5-minute TTL, so that two people cannot take the same seat under concurrency | 13 | M | 3 | US-301, US-302 |
| US-304 | As the system, I want a hold-expiry worker that releases seats, so that unpaid holds don't block real bookings | 5 | M | 4 | US-303 |
| US-305 | As a passenger, I want RAC/waitlist tickets with automatic promotion on cancellation and notification, so that I can travel when a seat frees up | 13 | S | 9 | US-302, US-602, US-701 |

### E4 — Booking & Checkout

| ID | Story | Pts | Pri | Sprint | Depends on |
|---|---|---|---|---|---|
| US-401 | As a passenger, I want to enter passenger details and berth/coach preferences, so that allocation respects my choices where possible | 5 | M | 4 | US-103, US-303 |
| US-402 | As a passenger, I want to confirm the booking and receive a PNR, so that I have a verifiable reservation | 8 | M | 4 | US-401, US-203 |
| US-403 | As a passenger, I want a downloadable e-ticket PDF with a QR code, so that I can show it at boarding | 5 | M | 4 | US-402 |
| US-404 | As a passenger, I want to add food/travel insurance to my booking, so that I can buy extras in one flow | 5 | C | 13 | US-402 |

### E5 — Payments & Reconciliation

| ID | Story | Pts | Pri | Sprint | Depends on |
|---|---|---|---|---|---|
| US-501 | As a passenger, I want to pay by UPI or card through the hosted PSP, so that card data never touches our systems | 8 | M | 5 | US-402 |
| US-502 | As the system, I want a signature-verified, idempotent webhook handler, so that replayed callbacks never double-credit a booking | 8 | M | 5 | US-501 |
| US-503 | As an accountant, I want a reconciliation job and PSP-initiated refunds, so that money movement is provable and reversible | 8 | M | 5 | US-502 |
| US-504 | As a passenger, I want multiple PSPs routed by success rate/cost, so that payment availability is higher | 8 | C | 13 | US-501 |

### E6 — Order Management

| ID | Story | Pts | Pri | Sprint | Depends on |
|---|---|---|---|---|---|
| US-601 | As a passenger, I want to view my bookings, status, history and invoices, so that I can track my trips | 5 | M | 5 | US-402 |
| US-602 | As a passenger, I want to cancel a booking and get a rule-based refund, so that I recover the correct amount per policy | 13 | M | 6 | US-402, US-503 |
| US-603 | As a passenger, I want to cancel only some co-passengers, so that the rest of my party can still travel | 8 | S | 10 | US-602 |
| US-604 | As a passenger, I want to change the date/train of my booking, so that I can reschedule with fare difference computed | 13 | S | 10 | US-602, US-303 |
| US-605 | As a passenger, I want to transfer a ticket to a nominee within the policy window, so that I can give up a trip I can't take | 8 | C | 13 | US-602 |

### E7 — Notifications

| ID | Story | Pts | Pri | Sprint | Depends on |
|---|---|---|---|---|---|
| US-701 | As a passenger, I want email/SMS for booking, payment, cancellation, refund and promotion, so that I'm informed of every state change | 5 | M | 2 | US-001 |
| US-702 | As the system, I want a transactional outbox with retry and DLQ, so that notifications are never silently lost | 8 | M | 4 | US-701 |
| US-703 | As a passenger, I want push notifications, so that I get faster updates on my phone | 5 | S | 12 | US-701 |

### E8 — TTE Operations

| ID | Story | Pts | Pri | Sprint | Depends on |
|---|---|---|---|---|---|
| US-801 | As a TTE, I want to scan a ticket QR and mark it boarded (online), so that I can verify passengers quickly | 8 | S | 10 | US-403 |
| US-802 | As a TTE, I want offline QR scanning with later sync, so that I can work without platform connectivity | 13 | S | 11 | US-801 |

### E9 — Admin & Back-office

| ID | Story | Pts | Pri | Sprint | Depends on |
|---|---|---|---|---|---|
| US-901 | As an admin, I want train/schedule CRUD with bulk upload and per-row validation errors, so that timetables are maintained accurately | 13 | M | 6 | US-301, US-104 |
| US-902 | As an admin, I want fare and quota configuration screens, so that business rules change without a deploy | 8 | M | 7 | US-203, US-302 |
| US-903 | As an admin, I want refund/dispute overrides with mandatory reason and immutable audit, so that exceptions are controlled | 8 | S | 11 | US-602, US-1102 |
| US-904 | As an admin, I want sales/refund/GST reports, so that finance and regulators get accurate exports | 8 | S | 11 | US-503 |

### E10 — Support

| ID | Story | Pts | Pri | Sprint | Depends on |
|---|---|---|---|---|---|
| US-1001 | As a passenger, I want a help centre and support-ticket raising with SLA tracking, so that I can get help with a booking | 8 | S | 12 | US-601, US-104 |

---

## 4. Acceptance Criteria — Critical Stories

### US-303 — Atomic seat hold (13 pts)

- Given seat S is free, when two users request a hold on S concurrently, exactly one receives `HOLD_CONFIRMED`.
- The losing request receives `SEAT_TAKEN` in < 1s with no 5xx.
- A hold is stored in Redis with a 300s TTL **and** a DB row with `UNIQUE (trip_id, segment_id, seat_id, date)`.
- The hold carries an idempotency key; replaying the same key returns the same hold, not a second one.
- On expiry, the seat becomes available for both general and premium quotas per configuration.

### US-502 — Idempotent payment webhook (8 pts)

- Given a PSP signature, when a webhook arrives, the signature is verified before any state change.
- A duplicate event ID is a no-op with HTTP 200.
- Out-of-order events (refund before capture) are rejected with a logged warning.
- A booking is marked PAID only after amount, currency and PNR are all matched.
- Reconciliation job reports any booking stuck in `PAYMENT_PENDING` > 15 minutes.

### US-602 — Cancellation & refund (13 pts)

- Given a confirmed booking, when cancellation is requested, the refund equals the configured slab for days-before-departure and quota.
- Reservation fee and payment gateway charges are non-refundable per configuration.
- Seats are released to inventory atomically with the cancellation state change.
- A refund initiation creates an auditable event and a notification job.
- A second cancellation request is a no-op and returns the original refund status.

---

## 5. Sprint Plan

| Sprint | Focus | Stories | Pts |
|---|---|---|---|
| 0 | Foundation | US-000, US-001, US-1105 | 24 |
| 1 | Identity + platform baseline + calibration | US-101, US-102, US-103, US-104, US-201, US-1103 | 31 |
| 2 | Search & fare + notifications base | US-202, US-203, US-204, US-701 | 26 |
| 3 | Inventory core | US-301, US-302, US-303 | 29 |
| 4 | Booking + ticket + outbox | US-304, US-401, US-402, US-403, US-702 | 31 |
| 5 | Payments + booking history | US-501, US-502, US-503, US-601 | 29 |
| 6 | Cancellation + admin schedules | US-602, US-901 | 26 |
| 7 | Hardening: security, audit, config, load test | US-1101, US-1102, US-902, US-0050 | 29 |
| 8 | MVP stabilisation, UAT, bug buffer | — | ~20 buffer |
| 9 | Phase 2: seat map, RAC, OAuth | US-205, US-305, US-105 | 24 |
| 10 | Phase 2: partial cancel, reschedule, TTE online | US-603, US-604, US-801 | 29 |
| 11 | Phase 2: offline TTE, overrides, reports | US-802, US-903, US-904 | 29 |
| 12 | Phase 2: support, i18n/a11y, push | US-1001, US-1104, US-703 | 21 |
| 13+ | Phase 3: add-ons, multi-PSP, transfer, service split, fraud ML | US-404, US-504, US-605 + new | TBD |

**MVP total (Sprints 0–8): ≈ 225 story points + buffer.**
**Phase 2 total (Sprints 9–12): ≈ 103 story points.**

---

## 6. Release Milestones

| Milestone | Exit criteria |
|---|---|
| **M0 — Platform ready** | Scaffold, CI green, migrations runnable, dev/staging up, observability dashboards exist |
| **M1 — MVF (minimum viable flow)** | A guest can search and a passenger can book and pay end-to-end in staging |
| **M2 — MVP release** | FR-01, 03–07, 09–11, 13–19, 23, 25, 28–29, 31 all pass UAT; no-oversell and payment-idempotency load tests green; zero Sev-1/Sev-2 open |
| **M3 — Operational** | RAC/waitlist, quotas, TTE verification, admin overrides, reports, accessibility audit passed |
| **M4 — Scale** | Service split evaluated, multi-PSP, fraud controls, dynamic pricing experiments |

---

## 7. Definition of Ready / Done

**Ready (before a story enters a sprint):**
- Acceptance criteria written and agreed with Product/QA.
- Dependencies identified and either done or scheduled earlier.
- UX/API contract sketch attached for non-trivial stories.
- Test data / external sandbox credentials available.

**Done:**
- Code reviewed and merged; lint/typecheck/unit/integration tests green.
- Acceptance criteria verified by QA (not just the developer).
- Audit events and metrics emitted where the story touches PII or money.
- Documentation/Runbook updated if operational behaviour changed.
- No open Sev-1/Sev-2 defects attributable to the story.

---

## 8. Risks & Watch Items

| Risk | Stories affected | Mitigation |
|---|---|---|
| Seat-hold correctness under concurrency | US-303, US-304, US-0050 | Build the k6 contention test in Sprint 3, not Sprint 7; treat it as a release gate |
| PSP sandbox delays | US-501…US-503 | Spike in Sprint 4; have a mock PSP adapter for local/CI tests |
| Fare/refund rules churn | US-203, US-602 | Rule engine + admin config (US-902) from the start; never hard-code slabs |
| Inventory model under-specified | US-301, US-302, US-305 | Resolve open question #7 from the requirements doc before Sprint 3 |
| Scope creep into agent features | US-104, US-9xx | Agent workflows explicitly Phase 2; keep MVP roles minimal |
| Velocity over-commitment | All | Sprint 1 is calibration; re-baseline after it before committing to M2 date |
