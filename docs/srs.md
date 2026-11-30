# Software Requirements Specification (SRS)
## Railway Ticket Reservation System

| Document control | |
|---|---|
| Project | Railway Ticket Reservation System ("Railway Express Tickets") |
| Document | Software Requirements Specification v1.0 |
| Date | 30 November 2026 |
| Status | Draft — for stakeholder review |
| Prepared by | Business Analysis |
| Based on | `docs/project-charter.md`, `docs/requirements-simple.md` |
| Reviewers | Product Owner, Engineering Lead, Operations, Finance, Compliance |

**Priority legend:** **[M] = Mandatory for MVP** (must be present for first release). **[F] = Future enhancement** (explicitly deferred; not in MVP acceptance). **[C] = Conditional** (MVP only if a stated dependency is confirmed).

---

# 1. Introduction

## 1.1 Purpose

This SRS defines the complete software requirements for a web-based Railway Ticket Reservation System. It is the authoritative baseline for agreement between business stakeholders and the delivery team, and the input to design, testing, and acceptance.

This document deliberately records **unresolved business decisions as open questions (Section 12)**. Where a policy value is unknown, the requirement states that the value is configurable and references the open question; it does not invent a rule.

## 1.2 Scope

The system supports:

- Train schedule and station-stop reference data
- Journey search between stations for a date
- Journey-based seat reservations (a seat may be reused for non-overlapping segments)
- Ticket booking, payment through a hosted gateway, and ticket delivery
- Cancellation and governed refund initiation
- Administration, reporting, audit, and reconciliation

The system does **not** include payment card processing, multimodal trip planning, physical ticket hardware, freight, or resale marketplaces. Detailed boundaries are in the Project Charter, Section 10.

## 1.3 Definitions, Acronyms, and Abbreviations

| Term | Definition |
|---|---|
| **Station** | A railway stopping point with an identifier and name. |
| **Train** | A railway service identified by number and name. |
| **Schedule** | A train's timetable instance, valid for a period and set of days of operation. |
| **Stop** | A station within a schedule, with sequence order, arrival time, departure time, and halt. |
| **Origin / Destination** | The boarding and alighting stops of a requested journey. |
| **Segment (journey segment)** | The ordered interval of stops from origin to destination. Represented as `[originSequence, destinationSequence)`. |
| **Overlap** | Two segments overlap if their intervals intersect. Non-overlapping segments may share a seat. |
| **Seat** | A reservable unit on a train/schedule, identified by a number within a coach/car. Coach and berth attributes are TBD (OQ-04). |
| **Seat hold** | A temporary, time-limited reservation of a seat pending payment. Duration is TBD (OQ-06). |
| **Booking** | A record linking a passenger, a journey, a seat, a fare, and a payment. |
| **PNR** | Passenger Name Record — the unique booking reference shown to the passenger. Format is TBD (OQ-09). |
| **Gateway** | SSLCommerz payment service (hosted checkout). |
| **tran_id** | Unique transaction identifier sent to the gateway. |
| **val_id** | Gateway validation identifier returned after a successful transaction. |
| **IPN** | Instant Payment Notification — server-to-server callback from the gateway. |
| **Reconciliation** | Matching system booking/payment records against gateway settlement records. |
| **FR / NFR / BR / VAL / ERR / AC / OQ** | Requirement, non-functional requirement, business rule, validation rule, error scenario, acceptance criterion, open question identifier. |

## 1.4 References

- IEEE Std 830-1998, *IEEE Recommended Practice for Software Requirements Specifications* (organizational style reference).
- `docs/project-charter.md` — authority, scope, goals, and boundaries.
- `docs/requirements-simple.md` — delivery phasing and MVP decisions.
- SSLCommerz v4 integration documentation — session, IPN, validation, and refund APIs.

## 1.5 Overview

Section 2 describes the product perspective and constraints. Section 3 contains functional and non-functional requirements, business rules, validation, and failure scenarios. Sections 4–6 define roles, workflows, and acceptance criteria. Section 12 lists open questions that must be resolved before the corresponding requirements can be finalised.

---

# 2. Overall Description

## 2.1 Product Perspective

The system is a self-contained web application. It is the authoritative source of truth for schedules, seat inventory, bookings, and payment state. It integrates with a hosted payment gateway and an email delivery provider. It is not a component of a larger reservation suite in Phase 1, but its interfaces are designed to support later channel integrations.

## 2.2 Product Functions

| Function | Summary | MVP? |
|---|---|---|
| F1 Identity | Register, login, logout, session management | [M] |
| F2 Reference data | Stations, trains, schedules, ordered stops | [M] |
| F3 Search | Find trains between stations for a date with fare | [M] |
| F4 Journey-based reservation | Allocate a seat for a segment without overlap | [M] |
| F5 Booking and ticket | Confirm booking, issue PNR and QR e-ticket | [M] |
| F6 Payment | Hosted checkout, IPN, server-side validation | [M] |
| F7 Cancellation and refund | Policy-driven cancellation, refund request, audit | [C] |
| F8 Administration | Maintain reference data and view bookings | [M] |
| F9 Reporting and audit | Payment reconciliation, audit trail, basic reports | [M] |
| F10 Notifications | Email confirmation and status messages | [C] |
| F11 Quotas, concessions, waitlist/RAC, conductor verification | Advanced railway operations | [F] |

## 2.3 User Classes

| Class | Description | Frequency | Privilege level |
|---|---|---|---|
| Guest | Unauthenticated visitor; may search only | Occasional | Read-only public |
| Passenger | Registered end user booking for self or declared others | Frequent | Own data only |
| Administrator | Maintains reference data and views bookings | Daily | Broad read/write, no direct refund approval |
| Finance officer | Reviews payments and refunds | Daily | Read + refund initiation |
| Support agent | Looks up bookings and assists passengers | Daily | Read-only + notes |
| Conductor / station staff | Verifies tickets | Daily | Verification only (future) |
| System / gateway | Automated interfaces | Continuous | Callback endpoints only |

## 2.4 Operating Environment

| Element | MVP assumption |
|---|---|
| Client | Modern web browser; responsive layout; JavaScript enabled |
| Server | Single web application deployed behind HTTPS |
| Database | Relational; SQLite for development, PostgreSQL for production **[C]** |
| External services | SSLCommerz sandbox → live; email provider; public callback URL |
| Language / currency | Interface language and currency are TBD (OQ-01, OQ-02) |

## 2.5 Design and Implementation Constraints

- One hosted payment gateway in MVP.
- No card data may be stored or processed by the system.
- Journey-based seat integrity is a correctness constraint that overrides throughput.
- All money movements must be idempotent and auditable.
- Small delivery team; solution must be operable without a large platform function.
- No separate backend service or message broker in MVP.

## 2.6 Assumptions and Dependencies

See Section 12 for the full open-question register. Dependencies requiring confirmation before design freeze:

1. Travel date range for which bookings may be made (OQ-07).
2. Refund policy values and who owns them (OQ-10).
3. Whether seat holds exist and their duration (OQ-06).
4. Whether multiple passengers may be booked under one booking (OQ-08).
5. Production hosting target, which determines the database choice (OQ-13).

## 2.7 Phasing

| Phase | Contents |
|---|---|
| **MVP (mandatory)** | FR-001…FR-090 marked [M] or [C]; core booking loop, admin reference data, payment validation, ticket, bookings, audit |
| **Future (deferred)** | FR-101…FR-118 marked [F]; quotas, concessions, waitlist/RAC, conductor verification, notifications expansion, multi-gateway, partner channels |

---

# 3. Specific Requirements

## 3.1 External Interface Requirements

### 3.1.1 User Interfaces

| ID | Requirement | Priority |
|---|---|---|
| UI-01 | The system shall provide screens for registration, login, search, seat selection, checkout, payment return, ticket view, booking history, and cancellation. | [M] |
| UI-02 | The system shall expose an administration area for reference data and booking lookup. | [M] |
| UI-03 | The interface shall display clear status for every booking and payment state. | [M] |
| UI-04 | The interface shall be usable on desktop and mobile viewports. | [M] |
| UI-05 | Accessibility conformance level is TBD (OQ-14); baseline keyboard navigation shall be provided. | [C] |

### 3.1.2 Software Interfaces

| ID | Requirement | Priority |
|---|---|---|
| IF-01 | The system shall call the gateway session API to initiate a payment. | [M] |
| IF-02 | The system shall accept gateway IPN callbacks at a public endpoint. | [M] |
| IF-03 | The system shall call the gateway validation API before confirming a payment. | [M] |
| IF-04 | The system shall call the gateway refund API when a cancellation requires a refund. | [C] |
| IF-05 | The system shall use a relational data store for all persistent domain data. | [M] |
| IF-06 | The system shall use a hosted email service for transactional messages, if enabled. | [C] |

### 3.1.3 Communications Interfaces

| ID | Requirement | Priority |
|---|---|---|
| COM-01 | All client–server communication shall use HTTPS. | [M] |
| COM-02 | All gateway communication shall use TLS 1.2 or higher. | [M] |
| COM-03 | Callback URLs shall be publicly reachable by the gateway. | [M] |

---

## 3.2 Functional Requirements

Each requirement has a unique ID, priority, statement, and acceptance criterion reference.

### 3.2.1 Identity and Access

| ID | Requirement | Priority | AC |
|---|---|---|---|
| FR-001 | The system shall allow a guest to register with an email address and password. | [M] | AC-01 |
| FR-002 | The system shall verify that an email address is unique before registration. | [M] | AC-01 |
| FR-003 | The system shall allow a registered user to log in and establish a session. | [M] | AC-01 |
| FR-004 | The system shall allow a user to log out and invalidate the session. | [M] | AC-01 |
| FR-005 | The system shall restrict all booking and account operations to authenticated users. | [M] | AC-01 |
| FR-006 | The system shall allow a user to maintain a list of passengers for whom they may book. | [C] | AC-02 |

### 3.2.2 Reference Data and Schedules

| ID | Requirement | Priority | AC |
|---|---|---|---|
| FR-010 | The system shall maintain stations with a unique code, display name, active flag, and ordering metadata. | [M] | AC-09 |
| FR-011 | The system shall maintain trains with a number and name. | [M] | AC-09 |
| FR-012 | The system shall maintain schedules linked to a train, with validity dates and days of operation. | [M] | AC-09 |
| FR-013 | The system shall maintain an ordered list of stops per schedule, each with arrival time, departure time, and sequence. | [M] | AC-09 |
| FR-014 | The system shall reject a schedule whose stop sequence is not strictly increasing or whose times are inconsistent. | [M] | AC-09 |
| FR-015 | The system shall allow an administrator to create, edit, deactivate, and bulk-load reference data with per-row validation feedback. | [M] | AC-09 |
| FR-016 | The system shall record coach and seat definitions for a schedule. Coach/berth attributes are defined by OQ-04. | [M] | AC-09 |

### 3.2.3 Journey Search

| ID | Requirement | Priority | AC |
|---|---|---|---|
| FR-020 | The system shall allow a user to search for trains between an origin and destination for a travel date. | [M] | AC-03 |
| FR-021 | The system shall return only schedules operating on the requested date with both origin and destination in the stop list, in correct order. | [M] | AC-03 |
| FR-022 | The system shall display for each result the train identity, origin/destination times, duration, and fare. | [M] | AC-03 |
| FR-023 | The system shall display seat availability for a requested segment, derived from journey-based inventory. | [M] | AC-04 |
| FR-024 | The system shall reject a search where origin equals destination or destination precedes origin. | [M] | AC-03 |

### 3.2.4 Journey-Based Seat Reservation

| ID | Requirement | Priority | AC |
|---|---|---|---|
| FR-030 | The system shall represent a journey as a segment `[originSequence, destinationSequence)`. | [M] | AC-04 |
| FR-031 | The system shall allow a seat to be allocated to two bookings on the same schedule and date only if their segments do not overlap. | [M] | AC-04 |
| FR-032 | The system shall reject any reservation whose segment overlaps an existing active reservation for the same seat, schedule, and date. | [M] | AC-04 |
| FR-033 | The system shall perform the overlap check and reservation creation atomically. | [M] | AC-04 |
| FR-034 | The system shall release seats when a hold expires, if holds are enabled (OQ-06). | [C] | AC-04 |
| FR-035 | The system shall record the exact origin and destination stop for each reservation. | [M] | AC-04 |
| FR-036 | The system shall permit a passenger to select a specific available seat where the seat-selection policy allows it (OQ-05). | [C] | AC-04 |

### 3.2.5 Booking and Ticketing

| ID | Requirement | Priority | AC |
|---|---|---|---|
| FR-040 | The system shall create a booking in a pending-payment state containing passenger, journey, seat, and fare. | [M] | AC-05 |
| FR-041 | The system shall assign a unique booking reference (PNR) at booking creation. Format is defined by OQ-09. | [M] | AC-05 |
| FR-042 | The system shall generate a unique transaction identifier for the gateway for each payment attempt. | [M] | AC-06 |
| FR-043 | The system shall calculate the payable amount from authoritative fare data, never from client input. | [M] | AC-05 |
| FR-044 | The system shall issue a ticket only after payment has been validated. | [M] | AC-06 |
| FR-045 | The system shall present a QR-encoded ticket containing the booking reference. | [M] | AC-07 |
| FR-046 | The system shall allow an authenticated user to view only bookings they own. | [M] | AC-08 |

### 3.2.6 Payment

| ID | Requirement | Priority | AC |
|---|---|---|---|
| FR-050 | The system shall initiate payment by calling the gateway session API with a unique transaction identifier and callback URLs. | [M] | AC-06 |
| FR-051 | The system shall redirect the passenger to the gateway-hosted payment page. | [M] | AC-06 |
| FR-052 | The system shall accept IPN callbacks from the gateway without requiring a user session. | [M] | AC-06 |
| FR-053 | The system shall call the gateway validation API using the validation identifier before changing a booking to confirmed. | [M] | AC-06 |
| FR-054 | The system shall verify that the validated amount, currency, and transaction identifier match the stored booking. | [M] | AC-06 |
| FR-055 | The system shall treat repeated callbacks for the same validation identifier as idempotent no-ops. | [M] | AC-06 |
| FR-056 | The system shall record the payment status, validation reference, and transaction reference against the booking. | [M] | AC-06 |

### 3.2.7 Cancellation and Refund

| ID | Requirement | Priority | AC |
|---|---|---|---|
| FR-060 | The system shall allow an owner to request cancellation of a confirmed booking. | [C] | AC-10 |
| FR-061 | The system shall determine the refund amount from a configurable policy table owned by Finance (OQ-10). | [C] | AC-10 |
| FR-062 | The system shall release the seat's segment when a booking is cancelled, subject to BR-06. | [C] | AC-10 |
| FR-063 | The system shall initiate a refund through the gateway and record the refund reference and status. | [C] | AC-10 |
| FR-064 | The system shall prevent cancellation of an already cancelled booking and report the current status. | [C] | AC-10 |
| FR-065 | The system shall create an audit record for every cancellation and refund initiation. | [C] | AC-10 |

### 3.2.8 Administration and Operations

| ID | Requirement | Priority | AC |
|---|---|---|---|
| FR-070 | The system shall provide an administrator interface for FR-010…FR-016. | [M] | AC-09 |
| FR-071 | The system shall allow staff to look up a booking by PNR or passenger details, subject to access control. | [M] | AC-09 |
| FR-072 | The system shall allow an administrator to view all bookings and their payment state. | [M] | AC-09 |
| FR-073 | The system shall prevent deletion of a booking that has a confirmed payment through the standard admin interface. | [M] | AC-09 |
| FR-074 | The system shall support a controlled exception workflow for correcting booking data, with mandatory reason (OQ-11). | [C] | AC-09 |
| FR-075 | The system shall maintain an audit trail for administrative changes to reference data and bookings. | [M] | AC-11 |

### 3.2.9 Reporting, Audit, and Reconciliation

| ID | Requirement | Priority | AC |
|---|---|---|---|
| FR-080 | The system shall record an audit event for every money-related state change. | [M] | AC-11 |
| FR-081 | The system shall record an audit event for access to passenger personal data. | [M] | AC-11 |
| FR-082 | The system shall provide a daily reconciliation report of confirmed bookings versus gateway records. | [C] | AC-11 |
| FR-083 | The system shall identify bookings pending payment beyond a configurable timeout (OQ-12). | [C] | AC-11 |
| FR-084 | The system shall provide basic sales and cancellation counts by date. | [C] | AC-11 |

### 3.2.10 Notifications

| ID | Requirement | Priority | AC |
|---|---|---|---|
| FR-090 | The system shall send an email containing the booking reference on successful booking/payment. | [C] | AC-07 |
| FR-091 | The system shall send a notification on cancellation and refund initiation. | [F] | — |
| FR-092 | The system shall send a notification when a hold expires or a payment fails. | [F] | — |

### 3.2.11 Future Enhancements (explicitly outside MVP)

| ID | Requirement | Priority |
|---|---|---|
| FR-101 | Support configurable booking quotas by passenger category. | [F] |
| FR-102 | Support concession eligibility rules and proof documents. | [F] |
| FR-103 | Support waitlist and RAC with automatic promotion on cancellation. | [F] |
| FR-104 | Support conductor/station ticket verification, including offline operation. | [F] |
| FR-105 | Support SMS and push notification channels. | [F] |
| FR-106 | Support multiple payment gateways with routing. | [F] |
| FR-107 | Support agent/partner booking channels. | [F] |
| FR-108 | Support multi-operator services and interlining. | [F] |
| FR-109 | Support dynamic fare rules. | [F] |
| FR-110 | Support seat/coach preference and berth allocation strategies. | [F] |
| FR-111 | Support internationalisation. | [F] |
| FR-112 | Support mobile application consumers via public APIs. | [F] |
| FR-113 | Support real-time train running information. | [F] |
| FR-114 | Support physical ticket printing integrations. | [F] |
| FR-115 | Support loyalty and promotional schemes. | [F] |
| FR-116 | Support structured reporting warehouse integration. | [F] |
| FR-117 | Support cancellation of individual passengers within a booking. | [F] |
| FR-118 | Support ticket transfer or nominee change. | [F] |

---

## 3.3 Non-Functional Requirements

### 3.3.1 Performance

| ID | Requirement | Priority |
|---|---|---|
| NFR-P01 | Search responses shall complete within 500 ms at p95 under normal load. | [M] |
| NFR-P02 | Availability checks shall complete within 500 ms at p95. | [M] |
| NFR-P03 | Booking creation shall complete within 2 s at p95, excluding gateway redirect time. | [M] |
| NFR-P04 | The system shall support the concurrent user target defined in OQ-15. | [C] |
| NFR-P05 | Seat allocation shall remain correct under concurrent requests for the same seat. | [M] |
| NFR-P06 | Gateway callback processing shall complete within 10 s at p95. | [M] |

### 3.3.2 Security

| ID | Requirement | Priority |
|---|---|---|
| NFR-S01 | All traffic shall be encrypted in transit using TLS 1.2 or higher. | [M] |
| NFR-S02 | Passwords shall be stored using a one-way salted hashing function. | [M] |
| NFR-S03 | Session tokens shall be protected against theft and replay. | [M] |
| NFR-S04 | Authorization shall be enforced server-side on every protected operation. | [M] |
| NFR-S05 | The system shall not log passwords, full card data, or complete personal identifiers. | [M] |
| NFR-S06 | Gateway callbacks shall be validated against authoritative gateway data before use. | [M] |
| NFR-S07 | The system shall apply rate limiting to search, booking, and callback endpoints. | [M] |
| NFR-S08 | Input shall be validated server-side regardless of client-side checks. | [M] |
| NFR-S09 | Audit records shall be append-only. | [M] |
| NFR-S10 | Data retention and deletion behaviour shall follow the policy in OQ-16. | [C] |

### 3.3.3 Reliability and Availability

| ID | Requirement | Priority |
|---|---|---|
| NFR-R01 | Service availability target: ≥ 99.5% monthly in MVP. | [M] |
| NFR-R02 | Recoverable backups shall be taken on a defined schedule (OQ-17). | [C] |
| NFR-R03 | The system shall recover from a database restore within the RTO defined in OQ-17. | [C] |
| NFR-R04 | External service failures shall produce a clear user message without corrupting booking state. | [M] |
| NFR-R05 | No confirmed booking shall be lost due to a gateway callback failure. | [M] |

### 3.3.4 Maintainability and Quality

| ID | Requirement | Priority |
|---|---|---|
| NFR-Q01 | Domain rules for journey segments and payment state shall be documented. | [M] |
| NFR-Q02 | Critical paths (allocation, payment validation, cancellation) shall have automated tests. | [M] |
| NFR-Q03 | Requirements shall be traceable to acceptance criteria via Section 13. | [M] |
| NFR-Q04 | The system shall emit structured logs, metrics, and traces for operational diagnosis. | [C] |

### 3.3.5 Compliance

| ID | Requirement | Priority |
|---|---|---|
| NFR-C01 | Cardholder data shall not be stored or processed by the system. | [M] |
| NFR-C02 | Access to passenger data shall be attributable to a user and timestamp. | [M] |
| NFR-C03 | Financial records shall be retained per the policy in OQ-16. | [C] |
| NFR-C04 | Accessibility conformance target shall follow OQ-14. | [C] |

---

## 3.4 Business Rules

Status: **Defined** means the rule is logical and approved for implementation. **TBD** means the value must be supplied by the named owner (see Section 12) before implementation.

| ID | Rule | Status |
|---|---|---|
| BR-01 | A journey is valid only if origin and destination are distinct stops of the same schedule and origin sequence is less than destination sequence. | Defined |
| BR-02 | A seat may serve multiple bookings on the same schedule and date only when their segments do not overlap. | Defined |
| BR-03 | Overlap is evaluated on the half-open interval `[originSequence, destinationSequence)`; a passenger alighting at stop j and another boarding at stop j do not overlap. | Defined |
| BR-04 | Availability is computed over active bookings only; cancelled and expired bookings do not consume a seat. | Defined |
| BR-05 | A ticket is valid only when the related payment has been validated by the gateway. | Defined |
| BR-06 | On cancellation, the seat segment is released. Whether released capacity may be immediately resold for the whole segment is governed by the cancellation policy (OQ-10). | TBD |
| BR-07 | The payable amount is derived from the authoritative fare for the schedule and journey, plus configured charges, minus approved concessions. Concession values are TBD (OQ-18). | TBD |
| BR-08 | Refund amount is determined by a Finance-owned policy table keyed by time before departure and booking status. Values are TBD (OQ-10). | TBD |
| BR-09 | Booking may be made only within the booking window defined in OQ-07. | TBD |
| BR-10 | A booking may contain one passenger in MVP unless OQ-08 is resolved otherwise. | TBD |
| BR-11 | Payment attempts are identified by a unique gateway transaction reference; retries create a new reference and do not duplicate a confirmed booking. | Defined |
| BR-12 | A validated gateway reference may be applied to exactly one booking. | Defined |
| BR-13 | Days of operation for a schedule determine which dates a journey may be booked. | Defined |
| BR-14 | Stop times are authoritative as configured; no inference of missing times is permitted without an approved rule (OQ-19). | TBD |
| BR-15 | Administrative corrections to confirmed bookings require a mandatory reason and are audited. | Defined |

---

## 3.5 Input Validation Requirements

| ID | Field / input | Rule | Priority |
|---|---|---|---|
| VAL-01 | Email | Required, syntactically valid, maximum length per OQ-20, case-insensitive uniqueness | [M] |
| VAL-02 | Password | Minimum strength policy per OQ-21 | [M] |
| VAL-03 | Station code | Required, must reference an active station | [M] |
| VAL-04 | Search date | Required, valid calendar date, within booking window (OQ-07) | [M] |
| VAL-05 | Origin/destination | Must satisfy BR-01 | [M] |
| VAL-06 | Travel date for booking | Must be a date on which the selected schedule operates (BR-13) | [M] |
| VAL-07 | Seat identifier | Must reference an active seat on the selected schedule | [M] |
| VAL-08 | Passenger name | Required, length and character policy per OQ-22 | [M] |
| VAL-09 | Passenger contact | Format policy per OQ-23 | [M] |
| VAL-10 | Amount | Server-computed only; client-supplied amount shall be rejected | [M] |
| VAL-11 | Gateway callback | Required fields: transaction reference, validation reference, status, amount, currency; signature/configured verification applied | [M] |
| VAL-12 | Bulk reference data file | Format per OQ-24; each row validated, invalid rows reported individually, valid rows may be committed only if policy allows (OQ-24) | [M] |
| VAL-13 | Cancellation request | Booking must exist, be owned by requester, and be in a cancellable state (OQ-25) | [C] |
| VAL-14 | All free text | Escaped and length-bounded to prevent injection and storage overflow | [M] |

---

## 3.6 Error and Failure Scenarios

| ID | Scenario | System response | Recovery | Priority |
|---|---|---|---|---|
| ERR-01 | Registration with an existing email | Reject with a non-disclosing message; do not reveal which accounts exist | User may log in or reset (future) | [M] |
| ERR-02 | Invalid login credentials | Generic failure message; no account enumeration | Retry permitted per rate limit | [M] |
| ERR-03 | Session expired | Redirect to login; preserve intended destination | Re-login and continue | [M] |
| ERR-04 | No trains found | Inform user and suggest nearby dates/stations | User changes criteria | [M] |
| ERR-05 | Seat taken during selection | Inform user seat is no longer available and show current availability | User selects another seat | [M] |
| ERR-06 | Concurrent allocation conflict | Return a controlled conflict response; never oversell | User retries | [M] |
| ERR-07 | Gateway session creation fails | Do not create a confirmed booking; show payment-unavailable message | Retry payment | [M] |
| ERR-08 | Payment failed or cancelled at gateway | Mark booking as failed/cancelled; release seat per BR-04 | User retries or abandons | [M] |
| ERR-09 | IPN received with unknown transaction reference | Log and reject; do not change any booking | Investigate via reconciliation | [M] |
| ERR-10 | IPN amount differs from stored amount | Reject, raise security alert, do not confirm | Finance review | [M] |
| ERR-11 | Duplicate validation reference | Return success with no state change (idempotent) | None required | [M] |
| ERR-12 | Validation API unavailable | Leave booking pending; schedule retry; do not confirm | Automatic retry or manual reconciliation | [M] |
| ERR-13 | Passenger attempts to access another user's booking | Deny with a neutral response | None | [M] |
| ERR-14 | Cancellation requested on a non-cancellable booking | Explain current status and reason | None | [C] |
| ERR-15 | Refund API failure | Record refund as "request failed"; keep audit trail | Retry or manual process (OQ-26) | [C] |
| ERR-16 | Database unavailable | Return a controlled error; no partial booking state | Retry after recovery | [M] |
| ERR-17 | Bulk upload partially invalid | Report per-row errors; commit policy per OQ-24 | Correct and re-upload | [M] |
| ERR-18 | Hold expires before payment | Release seat; pending booking moves to expired | User starts a new booking | [C] |

---

# 4. User Roles and Permissions

## 4.1 Role Definitions

| Role | Definition | MVP? |
|---|---|---|
| Guest | Unauthenticated visitor | [M] |
| Passenger | Authenticated booking user | [M] |
| Administrator | Maintains reference data and views bookings | [M] |
| Finance officer | Reviews payments and refunds | [C] |
| Support agent | Read-only booking lookup | [C] |
| Conductor / station staff | Ticket verification | [F] |
| System / gateway | Automated callback identity | [M] |

## 4.2 Permission Matrix

Legend: **✓** allowed, **—** denied, **O** allowed only for own records, **A** allowed with audit reason.

| Capability | Guest | Passenger | Admin | Finance | Support | Conductor | Gateway |
|---|---|---|---|---|---|---|---|
| Search trains and availability | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | — |
| Register / login | ✓ | — | — | — | — | — | — |
| Create booking | — | ✓ | — | — | — | — | — |
| View own bookings | — | ✓ | — | — | — | — | — |
| View any booking | — | — | ✓ | ✓ | ✓ | — | — |
| Cancel own booking | — | ✓ | — | — | — | — | — |
| Initiate refund | — | — | — | ✓ | — | — | — |
| Maintain stations/trains/stops | — | — | ✓ | — | — | — | — |
| Correct booking data | — | — | A | — | — | — | — |
| View audit and reconciliation | — | — | ✓ | ✓ | — | — | — |
| Submit IPN callback | — | — | — | — | — | — | ✓ |
| Verify ticket | — | — | — | — | — | ✓ [F] | — |

## 4.3 Permission Requirements

| ID | Requirement | Priority |
|---|---|---|
| PER-01 | Permission checks shall be enforced server-side independently of UI visibility. | [M] |
| PER-02 | A passenger shall never be able to view or modify another passenger's booking. | [M] |
| PER-03 | Refund initiation shall be restricted to the finance role. | [C] |
| PER-04 | Administrative corrections shall require a reason and produce an audit record. | [M] |
| PER-05 | Gateway callback endpoints shall be restricted to verified gateway traffic. | [M] |

---

# 5. Passenger Workflows

## 5.1 Registration and Login

1. Guest opens the registration screen and enters name, email, and password (VAL-01, VAL-02).
2. System validates input and checks email uniqueness (FR-001, FR-002).
3. System creates the account and establishes a session (FR-003).
4. User can log out at any time (FR-004).
5. **Alternate:** duplicate email → ERR-01. Invalid credentials → ERR-02. Expired session → ERR-03.

## 5.2 Search and Availability

1. Passenger enters origin, destination, and travel date.
2. System validates inputs (VAL-03, VAL-04, VAL-05) and checks the booking window (BR-09).
3. System returns operating schedules with ordered stops, times, duration, and fare (FR-020…FR-022).
4. System computes availability for the requested segment using journey-based inventory (FR-023, BR-02, BR-03).
5. **Alternate:** no results → ERR-04. Invalid route → VAL-05.

## 5.3 Seat Selection and Booking

1. Passenger selects a train and an available seat for the segment.
2. System re-checks availability atomically at selection time (FR-031…FR-033).
3. System creates a pending booking with a PNR and server-computed fare (FR-040…FR-043).
4. **Alternate:** seat taken → ERR-05/ERR-06.

## 5.4 Payment and Ticket

1. System initiates a gateway session with a unique transaction reference (FR-050).
2. Passenger is redirected to the hosted payment page (FR-051).
3. Gateway sends IPN to the system (FR-052).
4. System validates the transaction with the gateway and checks amount and currency (FR-053, FR-054).
5. System confirms the booking and issues the QR ticket (FR-044, FR-045).
6. Passenger returns to the success page and views the ticket.
7. **Alternate:** payment failure → ERR-08; validation unavailable → ERR-12; duplicate callback → ERR-11.

## 5.5 Booking History and Cancellation

1. Passenger opens booking history; system returns only their bookings (FR-046).
2. Passenger selects a confirmed booking and requests cancellation (FR-060).
3. System applies the refund policy (BR-08), releases the seat (BR-06), and initiates a refund (FR-062, FR-063).
4. System records audit events and notifies if enabled (FR-065, FR-090).
5. **Alternate:** non-cancellable state → ERR-14; refund failure → ERR-15.

---

# 6. Administrator Workflows

## 6.1 Reference Data Management

1. Administrator signs in and opens reference data (FR-070).
2. Creates or edits stations, trains, schedules, stops, coaches, and seats (FR-010…FR-016).
3. System enforces validation: unique codes, increasing stop sequence, consistent times (FR-014, VAL-12).
4. Bulk upload reports errors per row (ERR-17).
5. Changes are audited (FR-075).

## 6.2 Booking Lookup and Exception Handling

1. Administrator searches by PNR or passenger details (FR-071).
2. System displays booking and payment state (FR-072).
3. System prevents deletion of a booking with a confirmed payment (FR-073).
4. Where enabled, corrections require a reason and are audited (FR-074, BR-15, PER-04).

## 6.3 Reconciliation and Reporting

1. Finance officer opens the reconciliation view (FR-082).
2. System lists confirmed bookings without matching gateway records and bookings pending beyond the timeout (FR-083).
3. Officer reviews and records an outcome; system audits the action (FR-080).
4. Basic sales and cancellation counts are available by date (FR-084).

---

# 7. Railway Operational Workflows

## 7.1 Schedule Publication

1. Operations supplies the timetable: train, stations, stop sequence, arrival/departure, validity, days of operation.
2. Administrator loads it into the system (FR-012, FR-013).
3. System validates stop order and times (FR-014); inconsistent records are rejected.
4. A schedule becomes bookable only when its reference data is complete and active (FR-015).

## 7.2 Journey Construction

1. A journey is formed from two stops of the same schedule in increasing sequence (BR-01).
2. The system derives the segment interval from stop sequence numbers (FR-030).
3. Fare is derived from authoritative fare data for the schedule/journey (BR-07).

## 7.3 Seat Inventory Across a Journey

1. For a given schedule and travel date, the system collects all active bookings for each seat (BR-04).
2. A seat is offered for a requested segment only if no active booking interval overlaps it (BR-02, BR-03).
3. A passenger alighting at stop *j* and another boarding at stop *j* are treated as non-overlapping (BR-03).
4. On cancellation, the interval is removed from active inventory (BR-06).

## 7.4 Capacity and Exception Handling

1. When no seat is available for a segment, the system reports unavailability (FR-023).
2. Waitlist/RAC and quota-based capacity are future capabilities (FR-101…FR-103) and are not part of MVP.
3. Operational overrides require a reason and audit record (FR-074).

## 7.5 Ticket Verification (Future)

1. Conductor scans the QR ticket (FR-104).
2. System confirms the booking is confirmed and the journey/date match.
3. Offline verification and later synchronisation are future requirements.

---

# 8. Business Rule Traceability

| Rule | Related FR | Related workflow |
|---|---|---|
| BR-01 | FR-020, FR-024 | 5.2, 7.2 |
| BR-02, BR-03 | FR-031, FR-032, FR-023 | 5.3, 7.3 |
| BR-04 | FR-023, FR-062 | 7.3 |
| BR-05 | FR-044 | 5.4 |
| BR-06 | FR-062 | 7.3 |
| BR-07 | FR-043 | 7.2 |
| BR-08 | FR-061 | 5.5 |
| BR-09 | FR-020 | 5.2 |
| BR-11, BR-12 | FR-042, FR-055, FR-056 | 5.4 |
| BR-13 | FR-021 | 7.1 |
| BR-15 | FR-074 | 6.2 |

---

# 9. Acceptance Criteria for Major Features

Each criterion is testable. MVP criteria are mandatory for release.

## AC-01 — Registration and Login [M]
- Given a valid email and password, when the user registers, an account is created and a session is established.
- Given a duplicate email, when registration is attempted, the request is rejected without revealing account existence.
- Given a logged-in user, when they log out, the session is invalidated and protected pages are inaccessible.
- Given an expired session, when a protected action is attempted, the user is redirected to login.

## AC-02 — Passenger Profiles [C]
- Given an authenticated user, when they add a passenger, the record is stored and linked to that user.
- Given another user, when they attempt to view that passenger record, access is denied.

## AC-03 — Journey Search [M]
- Given an active schedule operating on the requested date with both selected stops in order, when a search is run, that schedule is returned with correct times and fare.
- Given a schedule that does not operate on the requested date, it is not returned.
- Given origin equals destination or reversed order, the search is rejected with a validation message.
- Given a route with no schedule, the system reports no results.

## AC-04 — Journey-Based Seat Reservation [M]
- Given seat S on schedule T and date D, when passenger A books `[stop1, stop3)` and passenger B books `[stop3, stop5)`, both bookings succeed.
- Given passenger C attempts `[stop2, stop4)` on the same seat/date, the booking is rejected as overlapping.
- Given two simultaneous requests for the same overlapping segment, exactly one succeeds and the other receives a conflict response.
- Given a cancelled booking, its segment no longer blocks availability.
- Given a held seat whose hold expires, the seat becomes available again (if holds enabled).

## AC-05 — Booking Creation [M]
- Given a selected seat and journey, when booking is created, it has a unique PNR, a pending-payment status, and an amount computed by the system.
- Given a client-supplied amount, the system ignores it and uses the authoritative fare.
- Given a seat that became unavailable before creation, no booking is created.

## AC-06 — Payment and Validation [M]
- Given a pending booking, when payment is initiated, a unique gateway transaction reference is generated and the user is redirected to the hosted page.
- Given a valid IPN and a successful validation with matching amount and currency, the booking becomes confirmed.
- Given an amount mismatch, the booking is not confirmed and a security alert is recorded.
- Given the same validation reference submitted twice, the second submission causes no state change.
- Given validation is unavailable, the booking remains pending and is retried or flagged for reconciliation.

## AC-07 — Ticket Delivery [M]
- Given a confirmed booking, when the passenger opens the ticket, it shows PNR, train, date, origin, destination, seat, passenger, and a scannable QR encoding the PNR.
- Given an unconfirmed booking, no ticket is displayed.
- If email is enabled, a message containing the PNR is sent after confirmation.

## AC-08 — Booking History [M]
- Given an authenticated passenger, when they open history, only their bookings are listed with correct status.
- Given another passenger's booking reference, access is denied.

## AC-09 — Administration and Reference Data [M]
- Given valid station/train/schedule/stop data, when an administrator saves it, the data is stored and becomes available to search.
- Given inconsistent stop sequence or times, the record is rejected with a specific error.
- Given a bulk file with some invalid rows, each invalid row is reported individually.
- Given a confirmed-payment booking, the administrator cannot delete it through the standard interface.
- All administrative changes appear in the audit trail.

## AC-10 — Cancellation and Refund [C]
- Given a confirmed booking and an approved policy, when cancellation is requested, the refund amount equals the policy result.
- Given cancellation, the seat segment becomes available again.
- Given a refund request, the system records the gateway reference and status.
- Given a second cancellation attempt, the system reports the current status and makes no change.
- Every cancellation and refund initiation is audited.

## AC-11 — Audit and Reconciliation [C/M]
- Every money-related state change produces an audit event with actor, timestamp, booking, and amount. [M]
- Access to passenger personal data is auditable. [M]
- The reconciliation report lists confirmed bookings without matching gateway records. [C]
- Bookings pending beyond the configured timeout are flagged. [C]

---

# 10. Security and Performance Summary

Security requirements are specified in NFR-S01…S10, PER-01…PER-05, VAL-11, VAL-14, and ERR-09…ERR-12. Performance requirements are specified in NFR-P01…P06.

Key combined guarantees:

1. **Payment integrity:** validated amount, currency, and transaction reference; idempotent callbacks; no client-controlled amount.
2. **Inventory integrity:** atomic segment-overlap check; no oversell under concurrency.
3. **Access control:** server-side authorization; strict ownership isolation; role-based admin and finance functions.
4. **Auditability:** append-only records for money and personal-data access.
5. **Resilience:** controlled degradation when gateway or validation services are unavailable.

---

# 11. Traceability Matrix

| Functional area | FR IDs | Workflows | Acceptance criteria |
|---|---|---|---|
| Identity | FR-001…FR-006 | 5.1 | AC-01, AC-02 |
| Reference data | FR-010…FR-016 | 7.1, 6.1 | AC-09 |
| Search | FR-020…FR-024 | 5.2, 7.2 | AC-03 |
| Journey reservation | FR-030…FR-036 | 5.3, 7.3 | AC-04 |
| Booking/ticket | FR-040…FR-046 | 5.3, 5.4, 5.5 | AC-05, AC-07, AC-08 |
| Payment | FR-050…FR-056 | 5.4 | AC-06 |
| Cancellation/refund | FR-060…FR-065 | 5.5 | AC-10 |
| Admin | FR-070…FR-075 | 6.1, 6.2 | AC-09 |
| Reporting/audit | FR-080…FR-084 | 6.3 | AC-11 |
| Notifications | FR-090…FR-092 | 5.5 | AC-07 |

---

# 12. Unclear Assumptions and Open Questions

These items must be resolved by the named owner before the related requirement is finalised. The SRS intentionally does not invent answers.

| ID | Open question | Owner | Blocks |
|---|---|---|---|
| OQ-01 | Which interface language(s) are required at launch? | Product | UI-05, FR-111 |
| OQ-02 | Is BDT the only supported currency? | Finance | FR-050, NFR, BR-07 |
| OQ-03 | How is a station code defined, and is there an authoritative source? | Operations | FR-010, VAL-03 |
| OQ-04 | What coach/seat model applies (classes, berth types, numbering)? | Operations | FR-016, FR-036 |
| OQ-05 | Can passengers choose a specific seat in MVP, or is allocation automatic? | Product | FR-036 |
| OQ-06 | Are seat holds used; if so, what is the duration and expiry rule? | Product / Tech | FR-034, BR-04, ERR-18 |
| OQ-07 | What is the booking window (how far ahead can a passenger book)? | Operations | FR-020, VAL-04, BR-09 |
| OQ-08 | Can one booking contain multiple passengers in MVP? | Product | BR-10, FR-040 |
| OQ-09 | What is the PNR format and length? | Operations | FR-041 |
| OQ-10 | What are the cancellation/refund slabs, who approves them, and can released seats be resold for the full segment? | Finance | BR-06, BR-08, FR-061 |
| OQ-11 | Which admin corrections are permitted and who approves them? | Product / Finance | FR-074 |
| OQ-12 | What is the pending-payment timeout? | Product / Tech | FR-083 |
| OQ-13 | What is the production hosting target (determines database choice)? | Tech Lead | NFR-R02, 2.4 |
| OQ-14 | What accessibility standard and conformance level apply? | Compliance | UI-05, NFR-C04 |
| OQ-15 | What concurrent-user and booking-throughput targets apply? | Product / Tech | NFR-P04 |
| OQ-16 | What are the data retention and deletion periods? | Compliance | NFR-S10, NFR-C03 |
| OQ-17 | What backup schedule, RPO, and RTO apply? | Tech Lead / Ops | NFR-R02, NFR-R03 |
| OQ-18 | Which concession categories exist and what proof is required? | Operations | BR-07, FR-102 |
| OQ-19 | How should missing or inconsistent stop times be handled? | Operations | BR-14 |
| OQ-20 | Maximum email length and normalisation rules? | Tech Lead | VAL-01 |
| OQ-21 | Password strength policy? | Security | VAL-02 |
| OQ-22 | Passenger name length and character rules? | Operations | VAL-08 |
| OQ-23 | Accepted phone/contact formats? | Operations | VAL-09 |
| OQ-24 | Bulk upload file format and whether partial commits are allowed? | Operations | VAL-12, ERR-17 |
| OQ-25 | Which booking states are cancellable? | Product / Finance | VAL-13, ERR-14 |
| OQ-26 | What is the fallback when the refund API is unavailable? | Finance | ERR-15 |

---

# 13. Requirement Counts and Priority Summary

| Category | Mandatory [M] | Conditional [C] | Future [F] |
|---|---|---|---|
| Functional | 43 | 14 | 20 |
| Non-functional | 22 | 7 | 0 |
| Validation / error / permission | 33 | 4 | 0 |
| Acceptance criteria | 9 (+1 mixed) | 2 | 0 |

*Counts are indicative and will be updated as open questions are resolved.*

---

**Approval**

| Role | Name | Signature | Date |
|---|---|---|---|
| Product Owner | | | |
| Engineering Lead | | | |
| Operations Representative | | | |
| Finance Representative | | | |
| Compliance Representative | | | |

*End of SRS.*
