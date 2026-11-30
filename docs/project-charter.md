# Project Charter — Railway Ticket Reservation System

| Document control | |
|---|---|
| **Project** | Railway Ticket Reservation System ("Railway Express Tickets") |
| **Document** | Project Charter v1.0 |
| **Date** | 30 November 2026 |
| **Status** | Draft for sponsor approval |
| **Prepared by** | Product Management / Architecture |
| **Sponsor** | [To be assigned] |
| **Project Manager** | [To be assigned] |
| **Technical Lead** | [To be assigned] |
| **Approvers** | Business Sponsor, Head of Engineering, Finance, Compliance |

> This charter authorises the project and defines its purpose, scope, and boundaries. It is the reference against which all later requirements, designs, and release decisions are judged. Detailed requirements are maintained in `docs/requirements-simple.md`; the delivery sequence is in `docs/step-by-step.md`.

---

## 1. Project Overview

Railway Ticket Reservation System is a web-based platform that lets passengers find train services, understand schedules and station stops, reserve a seat for a specific journey segment, pay securely, receive a ticket, and cancel with a governed refund.

Unlike a simple "seat = one full train" model, the system treats a seat as **reusable across non-overlapping parts of a journey**. A berth may be sold to one passenger from Dhaka to Chattogram and to a different passenger from Chattogram to Sylhet, but never to two passengers whose journeys overlap on the same seat and date. This journey-based inventory model is the core domain capability and the main source of technical risk.

The product will be delivered in phases. Phase 1 establishes a working, end-to-end booking loop with a small number of trains and stations. Later phases add operational depth (station stops, complex quotas and concessions, waitlists, conductor verification) and scale.

**High-level capability map**

| Capability | Description |
|---|---|
| Schedule management | Trains, timetable versions, days of operation, stations and stop sequence |
| Journey search | Find trains between stations for a date, with times, duration, and fare |
| Journey-based reservation | Reserve a seat for a defined origin–destination segment with no overlapping double-booking |
| Ticketing | Unique booking reference (PNR), passenger details, QR-coded e-ticket |
| Payment | Tokenised, hosted gateway checkout with server-side validation |
| Cancellation and refund | Policy-driven cancellation with refund initiation and reconciliation |
| Administration | Manage reference data, view bookings, handle exceptions |
| Audit and reporting | Trace money and inventory events; export operational and financial reports |

**Chosen delivery stack (subject to architecture review):** Next.js with TypeScript as a single application, a relational database (SQLite for early development, PostgreSQL for production), and SSLCommerz as the payment gateway. No separate backend service or message broker is planned for Phase 1.

---

## 2. Problem Statement

Passengers currently reserve train travel through manual or fragmented processes that create four recurring problems:

1. **No reliable availability.** Seat availability is not authoritative. Passengers can be told a seat is free when it is not, or a seat sits unsold because the seller does not know it is available for a later segment of the journey.
2. **Poor journey visibility.** Schedules and station stops are incomplete or inconsistent, so passengers cannot tell where a train stops, when it arrives, or whether a seat is free only for part of the route.
3. **Weak payment assurance.** Payment status is not verified against the gateway, creating a risk of tickets issued without payment, or paid customers left without a ticket. Duplicate callbacks can cause double charging or double fulfilment.
4. **Uncontrolled cancellation.** Refunds are manual, inconsistently calculated, and difficult to audit, leading to customer disputes and financial leakage.

Without a single system of record for inventory, schedules, and payment state, the organisation cannot scale ticket sales, trust its revenue reporting, or give passengers a predictable booking experience.

**Consequences of doing nothing:** continued manual effort, revenue leakage from seat under-utilisation, avoidable customer complaints, and no auditable trail for finance or regulators.

---

## 3. Project Objectives

Objectives are specific and testable. Each maps to a success criterion in Section 8.

| # | Objective | Target | Measure |
|---|---|---|---|
| O1 | Provide a self-service booking journey | A registered passenger can search, select a seat, pay, and receive a ticket without staff intervention | End-to-end user test in staging |
| O2 | Guarantee journey-based seat integrity | Zero double-booking of a seat for overlapping segments on the same train and date | Automated concurrency test; production audit |
| O3 | Publish accurate schedules and station stops | Every booked train has an ordered stop list with arrival/departure times and days of operation | Data quality check on 100% of active trains |
| O4 | Make payment state trustworthy | Every ticket is backed by a server-validated gateway response; no duplicate fulfilment | Reconciliation report; replay test of callbacks |
| O5 | Govern cancellations and refunds | All cancellations follow a configurable policy, produce a refund request, and are auditable | 100% of cancellations have a policy result and audit record |
| O6 | Establish an operational baseline | Staff can maintain trains, fares, and bookings through an admin interface | Admin acceptance test |
| O7 | Build for safe growth | Architecture supports the next phase (more stations, quotas, waitlists, higher load) without a rewrite | Architecture review sign-off |
| O8 | Protect passenger data | Passenger and payment metadata are access-controlled and auditable | Security review; no sensitive data in logs |

---

## 4. Target Users and Stakeholders

### 4.1 Users

| User | Role in the system | Primary need | Key concern |
|---|---|---|---|
| Guest visitor | Anonymous searcher | See trains, stops, times, and fares before committing | Speed and clarity of information |
| Registered passenger | Primary booking user | Reserve a seat for a specific journey, pay, download ticket, cancel | Availability accuracy, fair fare, reliable refund |
| Frequent commuter | Repeat passenger | Rebook familiar routes quickly | Saved details and short checkout |
| Family / group traveller | Multi-seat passenger | Reserve multiple adjacent seats on the same journey | Seats together in one coach |
| Concession-eligible passenger | Senior, student, disability, child | Apply valid concession | Simple eligibility and proof handling |
| Admin / back-office operator | Data and order maintainer | Manage trains, stops, fares, bookings, exceptions | Accurate data and bulk-edit safety |
| Finance / reconciliation officer | Money owner | Verify payments, refunds, and daily settlement | Completeness and auditability |
| Customer support agent | Issue resolver | Look up a booking and guide the passenger | Fast, read-only lookup with audit |
| Conductor / station staff (later phase) | Ticket verifier | Verify a ticket on board or at the gate | Offline-capable verification |
| Compliance / security officer | Control owner | Evidence of data access and money movement | Retention, access control, audit trail |

### 4.2 Stakeholders

| Stakeholder | Interest | Influence | Engagement |
|---|---|---|---|
| Executive sponsor | Funding, business case, strategic fit | High | Monthly steering review |
| Product owner | Prioritisation and acceptance | High | Weekly backlog review |
| Engineering team | Delivery and technical quality | High | Daily stand-up, sprint reviews |
| Operations / station staff | timetable accuracy and day-to-day use | Medium | UAT and training |
| Finance | Gateway settlement, refunds, reporting | High | Payment and reporting sign-off |
| Legal / compliance | Passenger data, consumer rules, record keeping | High | Gate review before launch |
| Payment gateway partner | Integration and settlement | Medium | Sandbox and go-live coordination |
| Passenger representatives | Usability and fairness of policies | Medium | UAT feedback |
| Infrastructure / DevOps | Hosting, uptime, backups | Medium | Deployment and DR readiness |

---

## 5. Business Goals

| # | Business goal | Rationale |
|---|---|---|
| G1 | Increase ticket sales through a convenient self-service channel | Removes dependency on counter hours and manual reservation |
| G2 | Improve seat utilisation on intermediate segments | Journey-based inventory sells the same berth more than once per day where journeys do not overlap |
| G3 | Reduce revenue leakage and manual reconciliation | Automated gateway validation and daily settlement replace spreadsheet checks |
| G4 | Improve passenger trust and satisfaction | Accurate availability, transparent fares, and predictable refunds reduce complaints |
| G5 | Reduce operating cost per booking | Self-service, admin bulk operations, and fewer manual corrections |
| G6 | Build a compliant, auditable platform | Financial and passenger-data obligations are met from the start |
| G7 | Create a foundation for future channels | The same core can later serve mobile apps, agents, and partner portals |

**Alignment:** these goals support the organisation's wider digitisation programme and its obligation to provide accessible, transparent public transport services.

---

## 6. Expected Outcomes

### 6.1 Business outcomes (target within 6 months of launch)

| Outcome | Target |
|---|---|
| Self-service adoption | ≥ 80% of bookings completed without staff assistance |
| Booking completion rate | ≥ 90% of started checkouts that reach payment are completed |
| Reduction in manual corrections | ≥ 50% fewer staff edits to bookings and fares |
| Support contact rate | ≤ 5% of bookings generate a support contact |
| Revenue visibility | 100% of confirmed tickets reconciled against gateway settlement daily |

### 6.2 Technical and operational outcomes

| Outcome | Target |
|---|---|
| Single source of truth | One authoritative record for schedule, inventory, booking, and payment state |
| Zero oversell | No seat sold twice for an overlapping journey segment |
| Auditable money flow | Every payment and refund event traceable to a booking and a gateway reference |
| Recoverable operations | Documented backup and restore with defined RPO/RTO |
| Maintainable codebase | Modular design, automated tests on critical paths, documented domain model |
| Phased extensibility | New stations, trains, quotas, and fare rules added through configuration, not code changes |

### 6.3 Deliverables

| Deliverable | Phase |
|---|---|
| Requirements and domain model | Phase 0 |
| Working search, seat selection, booking, payment, ticket, and booking history | Phase 1 |
| Admin reference-data management and reporting | Phase 1 |
| Cancellation, refund, and reconciliation | Phase 1/2 |
| Station-stop-aware journey planning and complex quotas/concessions | Phase 2 |
| Waitlist/RAC, conductor verification, notifications, accessibility enhancements | Phase 2/3 |
| Operations documentation, runbooks, and handover | Each phase |

---

## 7. Project Assumptions and Constraints

### 7.1 Assumptions

| # | Assumption | Impact if false |
|---|---|---|
| A1 | A single rail operator is in scope for launch | Multi-operator interlining changes the data model and settlement design |
| A2 | One currency (BDT) and one payment gateway (SSLCommerz) | Multi-currency or multi-PSP requires routing and reconciliation changes |
| A3 | Fares are configured by staff and are not dynamically priced | Dynamic pricing adds a rule engine and approval workflow |
| A4 | Internet connectivity is available to passengers at booking time | Offline booking would need a different architecture |
| A5 | Passengers accept email/QR tickets for Phase 1 | Physical printing or gate hardware would add integration scope |
| A6 | Reference data (stations, trains, stops) can be loaded by admin or bulk import | A live timetable feed integration would be a new dependency |
| A7 | The team can obtain sandbox and later live gateway credentials | Payment testing cannot complete without them |
| A8 | SQLite is acceptable for development; production will use PostgreSQL | Serverless deployment with a read-only filesystem requires an early DB change |
| A9 | Cancellation refunds are initiated by the platform through the gateway | Manual refunds outside the system weaken auditability |

### 7.2 Constraints

| # | Constraint | Type |
|---|---|---|
| C1 | No double-booking of a seat for overlapping journey segments | Functional / non-negotiable |
| C2 | All payment state must be server-validated against the gateway | Security / non-negotiable |
| C3 | All money events must be idempotent and auditable | Financial / non-negotiable |
| C4 | Passenger personal data must be access-controlled and masked in logs | Compliance |
| C5 | Card data must not be stored or processed by the platform (hosted checkout only) | Compliance / PCI scope |
| C6 | Phase 1 delivery is intentionally small; advanced rail operations are phased | Scope / schedule |
| C7 | Team is small; solution must remain operable without a large platform team | Resource |
| C8 | Launch date and budget are set by the sponsor [confirm] | Commercial |

---

## 8. Success Criteria

### 8.1 Acceptance gates

A release is accepted only when all of the following are true:

1. **End-to-end flow:** a passenger can search, reserve, pay in sandbox, view a ticket, and see it in booking history without manual intervention.
2. **Journey integrity:** an automated test proves two non-overlapping segments on one seat can be sold, and that an overlapping segment is rejected.
3. **Payment integrity:** a replayed gateway callback does not create a second payment or a second ticket; a tampered amount is rejected.
4. **Ownership:** a passenger cannot view or cancel another passenger's booking.
5. **Data accuracy:** every active train has an ordered station-stop list and correct days of operation.
6. **Auditability:** every payment, cancellation, and refund has an audit record linking booking, amount, and gateway reference.
7. **Operational readiness:** runbook, backup/restore test, and monitoring are in place.

### 8.2 KPIs and quality targets

| Area | Metric | Target |
|---|---|---|
| Availability | Service uptime (monthly) | ≥ 99.5% in Phase 1, ≥ 99.9% thereafter |
| Performance | Search response time (p95) | ≤ 500 ms |
| Performance | Booking confirmation (p95) | ≤ 2 s excluding gateway redirect |
| Correctness | Double-booking incidents | 0 |
| Finance | Unreconciled confirmed payments | 0 after daily job |
| Usability | Checkout completion rate | ≥ 90% |
| Quality | Critical defects at release | 0 open Sev-1/Sev-2 |
| Security | High-severity findings at release | 0 unremediated |

### 8.3 Business success signal

The project is considered successful when passengers can complete bookings independently, finance can reconcile daily revenue without manual correction, and operations can update schedules through an admin interface — with no oversell or payment-integrity incidents in the first 90 days.

---

## 9. Project Risks

Likelihood and impact are rated Low / Medium / High.

| # | Risk | L | I | Mitigation | Owner |
|---|---|---|---|---|---|
| R1 | Journey-based inventory is under-specified; overlapping-segment rules are wrong | H | H | Freeze the inventory model before schema build; write concurrency and segment tests first | Tech Lead |
| R2 | Gateway sandbox callbacks cannot reach a local/dev environment | M | M | Use a public tunnel early; define callback URLs before integration begins | Tech Lead |
| R3 | Duplicate or out-of-order gateway callbacks cause double fulfilment | M | H | Unique gateway validation reference, amount check, idempotent handler, replay test | Tech Lead |
| R4 | Timetable and station-stop data is incomplete or wrong | H | H | Bulk import with validation; admin review sign-off before a train is bookable | Operations |
| R5 | Scope expands into quotas, waitlists, agents, and conductor apps too early | H | M | Enforce phase boundaries in this charter; product owner approves any addition | Product Owner |
| R6 | Cancellation and refund rules are unclear or change frequently | M | H | Configurable policy table; finance owns rule approval; no hard-coded slabs | Finance / PO |
| R7 | SQLite chosen for speed cannot support production deployment model | M | M | Confirm hosting target early; switch to PostgreSQL before go-live | Tech Lead |
| R8 | Passenger data handling fails compliance review | M | H | Access control, masking, retention policy, and audit review before launch | Compliance |
| R9 | Small team over-commits on timeline | H | M | Phase-gated delivery; re-baseline after first sprint; cut scope before quality | PM |
| R10 | Gateway or provider outage blocks all sales | L | H | Clear user messaging, status page, retry and reconciliation process | Ops |
| R11 | Users cannot get refunds after cancellation due to gateway limitation | M | M | Define fallback manual refund process with audit record | Finance |
| R12 | No ownership of reference data leads to stale schedules | M | M | Named operations owner and periodic data review | Operations |

**Escalation:** any High/High risk must be reviewed at every steering meeting until closed or transferred.

---

## 10. Project Boundaries

### 10.1 In scope

**Phase 1 — core booking system**
- User registration, login, logout, and profile
- Train and station reference data, including ordered station stops, times, and days of operation
- Journey search between stations for a given date, with fare display
- Journey-based seat reservation for a defined origin–destination segment, with a no-overlap guarantee
- Booking creation with a unique booking reference (PNR)
- Hosted gateway payment with server-side validation and callback handling
- QR-coded e-ticket and booking history
- Cancellation with policy-driven refund initiation and audit record
- Admin screens for trains, stops, fares, and bookings
- Basic reporting and reconciliation, audit logging, monitoring, backup/restore

**Phase 2 — operational depth**
- Additional quotas and concession rules, waitlist/RAC with promotion
- Richer station-stop and connection information
- Conductor/station ticket verification, including offline QR scanning
- Email/SMS notifications, enhanced reporting, accessibility improvements

**Phase 3 — scale and channels**
- Higher load, possible separation of search and booking components
- Multi-PSP routing, agent/partner channels, mobile consumer app

### 10.2 Out of scope

- Building a payment gateway or storing/processing card data
- Multimodal trip planning (bus, flight, metro routing)
- Physical ticket printers, gate hardware, platform displays
- Freight, parcels, and international/interline rail services
- Dynamic pricing, auction or resale marketplaces, loyalty schemes
- Blockchain/NFT ticketing
- Real-time train tracking and GPS-based predictions
- Full enterprise ERP, HR, or accounting system integration

### 10.3 Scope change control

Any change that adds a capability listed as out of scope, or that increases the phase count, requires a written change request approved by the sponsor, product owner, and technical lead. The request must state the business reason, the impact on cost/schedule/quality, and which currently planned item will be removed or deferred.

---

## 11. Governance and Approval

| Forum | Frequency | Purpose |
|---|---|---|
| Steering committee | Monthly | Sponsor decisions, risk escalation, scope changes |
| Product backlog review | Weekly | Prioritisation, acceptance of features |
| Technical design review | Per major component | Architecture and security sign-off |
| Release readiness review | Per release | Gate criteria, defect review, go/no-go |

**Next steps after approval:** confirm the sponsor and owners, freeze the journey-based inventory rules, confirm the production hosting target, and authorise Phase 1 delivery.

---

## Approval Signatures

| Role | Name | Signature | Date |
|---|---|---|---|
| Executive Sponsor | | | |
| Head of Engineering | | | |
| Product Owner | | | |
| Finance Representative | | | |
| Compliance Representative | | | |

*End of charter.*
