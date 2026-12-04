# Domain Analysis — Railway Ticket Reservation System

| Document control | |
|---|---|
| Project | Railway Ticket Reservation System |
| Document | Domain Analysis v1.0 |
| Date | 30 November 2026 |
| Status | Draft — for domain review |
| Prepared by | Railway Domain Expert / Senior Backend Engineering |
| Related | `docs/srs.md`, `docs/project-charter.md` |
| Note | **Conceptual analysis only. No database schema and no source code.** |

---

## 0. Purpose and Reading Guide

This document defines the railway domain vocabulary, the relationships between domain concepts, and the rules that govern journey-based seat reservations. It exists to prevent the most common failure mode in railway booking systems: treating a train seat as a single-day, all-route resource rather than a resource that can serve several non-overlapping journeys in one day.

Section 1 defines the core concepts. Section 2 works through a realistic example on the Chattogram → Feni → Cumilla → Dhaka route. Section 3 defines availability and overlap rules. Sections 4–10 cover fares, booking, cancellation, passengers, and tickets. Section 11 records every business rule that still needs an explicit decision.

---

# 1. Core Domain Concepts

## 1.1 Station

A **station** is a physical railway location where passengers may board or alight. It has a stable identity, a name, and a code. A station is independent of any train or route.

Important distinctions:

- A station is **not** the same as a stop. A stop is a station's occurrence within a route.
- A station may be active or inactive for booking.
- A station may have multiple platforms or terminals; platform assignment is an operational detail, not a reservation attribute in MVP.
- The authoritative source for station codes and names is unresolved (DBR-01).

## 1.2 Train

A **train** is a persistent service identity — for example, a named or numbered service such as "Subarna Express". It exists independently of any particular day.

A train is not bookable by itself. What passengers book is a seat on a **dated journey** of that train.

A train may have:

- A direction and a pair of terminal stations
- A default route
- A default rake/coach composition
- A set of scheduled days of operation

Rules about whether a train identity can change its route or renumber mid-season are unresolved (DBR-02).

## 1.3 Route

A **route** is an ordered list of stations that a train serves. It is a template: it describes where the train goes, not when.

A route has:

- An ordered sequence of stations
- A version or validity period, because timetables change
- Optionally, planned running times between stops

A route is not the same as a timetable. The route says *Chattogram, Feni, Cumilla, Dhaka*. The timetable says *departs Chattogram 18:30, arrives Dhaka 23:30 on Monday to Saturday*.

Rules about route versioning and mid-season changes are unresolved (DBR-03).

## 1.4 Route Stop

A **route stop** is one station's position in a route. It carries:

- Sequence number
- Station reference
- Scheduled arrival and departure time
- Halt duration
- Stop type: terminal, intermediate commercial halt, technical halt, or crew change point

The stop type matters commercially: a technical halt may exist for operational reasons and may not permit boarding or alighting. Whether technical stops are bookable is unresolved (DBR-04).

Route stops are the foundation of journey math. All segment rules are expressed in terms of route-stop sequence numbers, not station names and not clock times. This avoids errors when a train is late: the *order* of stops remains authoritative even if actual times drift.

## 1.5 Train Schedule (Timetable Template)

A **schedule** is a route plus a time plan and a recurrence rule:

- Valid-from and valid-to dates
- Days of operation (for example, Sunday to Friday)
- Departure time from the originating stop
- Arrival and departure times at each route stop
- Train identity and version

A schedule is a repeating template. It does not represent a particular calendar date.

## 1.6 Dated Journey (Service Instance)

A **dated journey** is a schedule applied to a specific travel date. For example: *Subarna Express, schedule version 3, travelling on 5 December 2026*.

This is the central object for inventory and reservations:

- Seat occupancy belongs to a dated journey, not to a train and not to a schedule template.
- A booking always references a dated journey.
- A dated journey may be cancelled, partially cancelled, rescheduled, or substituted by another train. Operational handling of these events is unresolved (DBR-05).

Two distinct dates must be carefully separated:

| Date | Meaning |
|---|---|
| Journey date / departure date | The date on which the train departs its origin |
| Local calendar date at a stop | The date at a station the train may reach after midnight |

For overnight services, a segment boarding after midnight still belongs to the journey that started the previous evening. The rule for date attribution is unresolved (DBR-06).

## 1.7 Coach, Seat Class, and Physical Seat

A **consist** (or rake) is the set of coaches attached to a train on a dated journey. A **coach** is a physical carriage with an identifier, a class, a capacity, and a layout.

A **seat class** is a commercial product category, for example:

- AC chair car
- Non-AC sitting
- Sleeper class
- AC 3-tier / 2-tier

A seat class is not identical to a coach type: one class may be available in several coaches, and one coach may be subdivided into classes on some railways. The mapping is unresolved (DBR-07).

A **physical seat** is a specific reservable unit inside a coach. Depending on the class it may be:

- A numbered seat in a sitting coach
- A berth in a sleeper coach, with a berth type such as lower, middle, upper, or side

The physical seat is the resource being reserved. A **reservation** is a claim on that resource for a specific interval of a dated journey.

Key consequences for the backend:

- Seat identity must remain stable across dates for the same coach and rake.
- If the rake composition changes, seat-to-coach mapping may change. The rule for handling coach substitution after tickets are sold is unresolved (DBR-08).
- Maintenance blocks and staff reservations consume seats without a passenger ticket. The list of such block types is unresolved (DBR-09).

## 1.8 Origin and Destination Stations

For a passenger, the **origin** is the stop where they board and the **destination** is the stop where they alight. These are chosen from the stops of a dated journey.

Properties:

- Origin and destination must both be stops of the same dated journey.
- Origin sequence must be strictly less than destination sequence.
- Origin and destination must be distinct.
- They need not be the train's terminal stations.

A passenger travelling Feni → Dhaka on the example train has origin Feni and destination Dhaka; the train itself originates at Chattogram.

Whether a passenger may board at a technical halt or alight at a stop not marked for commercial traffic is unresolved (DBR-04).

## 1.9 Intermediate Station Stops

An **intermediate stop** is any stop strictly between a booking's origin and destination. The passenger remains on board; the train halts, and other passengers may board or alight.

Intermediate stops are what make journey-based seat reuse possible: they are the boundaries at which one passenger's claim ends and another's begins.

Operational questions that must be decided:

- Minimum dwell/turnover time required before a seat can be reassigned at the same stop (DBR-10).
- Whether a seat must be released only after the train departs the stop (DBR-11).
- What happens to a waiting passenger's claim if the incoming train is late (DBR-12).

## 1.10 Journey Segment

A **journey segment** is the interval of a dated journey between a boarding stop and an alighting stop. Formally, if a route has stops numbered `0..n-1`, a journey from stop `i` to stop `j` (with `i < j`) occupies the interval `[i, j)`.

It is useful to distinguish three related terms:

| Term | Meaning |
|---|---|
| Leg | One consecutive pair of stops, e.g. Feni → Cumilla. A route with 4 stops has 3 legs. |
| Journey | A passenger's requested trip, expressed as `[originSequence, destinationSequence)`. |
| Occupancy interval | The set of legs of a dated journey during which a physical seat is claimed by one reservation. |

A journey of `k` legs consumes `k` occupancy intervals on one physical seat.

## 1.11 Reservation, Booking, Passenger, and Ticket (conceptual)

These are distinct concepts that are often incorrectly merged:

- **Passenger** — a person who travels.
- **Passenger profile** — reusable personal details held for an account holder.
- **Booking** — a commercial transaction: who booked, which dated journey, which seats, which passengers, what amount, what payment state.
- **Reservation** — the claim of one seat for one occupancy interval. A booking normally contains one reservation per passenger, but a group booking contains several.
- **Ticket** — the proof of a reservation, carrying the booking reference and journey details.
- **Payment** — the gateway transaction that funds the booking.
- **Refund** — the return of some or all of a payment following cancellation.

A single booking can contain multiple passengers, each with a separate seat and separate occupancy interval. Whether MVP supports group bookings is unresolved (DBR-13).

---

# 2. Realistic Example — Chattogram → Feni → Cumilla → Dhaka

## 2.1 The route and stops

Illustrative train: **Subarna Express** (codes and times are illustrative, not authoritative).

| Sequence | Station | Code | Arrival | Departure | Stop type |
|---|---|---|---|---|---|
| 0 | Chattogram | CTC | — | 18:30 | Origin terminal |
| 1 | Feni | FEN | 20:15 | 20:20 | Intermediate commercial halt |
| 2 | Cumilla | CMI | 21:40 | 21:45 | Intermediate commercial halt |
| 3 | Dhaka | DHK | 23:30 | — | Destination terminal |

Legs:

| Leg | From | To |
|---|---|---|
| L0 | Chattogram | Feni |
| L1 | Feni | Cumilla |
| L2 | Cumilla | Dhaka |

The **dated journey** in this example is *Subarna Express on 2026-12-05*.

## 2.2 Coaches and seats

Assume the dated journey includes coach **S1**, a sleeper coach with seats (berths) numbered 1–48. We follow two physical seats: **S1-12** and **S1-13**.

## 2.3 One physical seat, three passengers

The following three reservations all use **the same physical seat S1-12** on the same dated journey:

| Reservation | Passenger | Origin | Destination | Interval | Legs occupied |
|---|---|---|---|---|---|
| R-101 | Mr. A | Chattogram (0) | Feni (1) | `[0,1)` | L0 |
| R-102 | Ms. B | Feni (1) | Cumilla (2) | `[1,2)` | L1 |
| R-103 | Mr. C | Cumilla (2) | Dhaka (3) | `[2,3)` | L2 |

Occupancy map for S1-12:

| Leg | Occupant | Boarded | Alights |
|---|---|---|---|
| L0 CTC→FEN | Mr. A | Chattogram | Feni |
| L1 FEN→CMI | Ms. B | Feni | Cumilla |
| L2 CMI→DHK | Mr. C | Cumilla | Dhaka |

**Why this is valid:** the intervals `[0,1)`, `[1,2)`, and `[2,3)` share only boundary points. Mr. A alights at Feni and Ms. B boards at Feni; Ms. B alights at Cumilla and Mr. C boards at Cumilla. No two passengers are ever assigned the seat on the same leg.

This is the core commercial value of journey-based reservations: one berth generates three ticket sales in a single day.

## 2.4 A conflicting request on the same seat

Now consider a fourth request:

| Request | Passenger | Origin | Destination | Interval | Outcome on S1-12 |
|---|---|---|---|---|---|
| R-104 | Mrs. D | Chattogram (0) | Cumilla (2) | `[0,2)` | **Rejected** — overlaps R-101 on L0 and R-102 on L1 |

Mrs. D's journey spans legs L0 and L1. It therefore intersects both existing reservations on S1-12. The system must not allocate that seat to her; she may be offered another seat where legs L0 and L1 are both free.

## 2.5 A second example showing boundary reuse and rejection

Seat **S1-13**:

| Reservation | Passenger | Journey | Interval | Outcome |
|---|---|---|---|---|
| R-201 | Mr. E | Feni → Dhaka | `[1,3)` | Accepted — occupies L1 and L2 |
| R-202 | Ms. F | Chattogram → Feni | `[0,1)` | Accepted — boundary at Feni, no overlap with R-201 |
| R-203 | Mr. G | Cumilla → Dhaka | `[2,3)` | **Rejected** — overlaps R-201 on L2 |

Occupancy map for S1-13:

| Leg | Occupant |
|---|---|
| L0 CTC→FEN | Ms. F |
| L1 FEN→CMI | Mr. E |
| L2 CMI→DHK | Mr. E |

## 2.6 A seat blocked for the full journey

Seat **S1-14**:

| Reservation | Passenger | Journey | Interval |
|---|---|---|---|
| R-301 | Ms. H | Chattogram → Dhaka | `[0,3)` |

This reservation occupies all three legs. No other passenger can use S1-14 on this dated journey.

## 2.7 Effect of cancellation

If reservation R-102 (Ms. B, Feni → Cumilla on S1-12) is cancelled, leg L1 becomes free again. A new passenger may then reserve Feni → Cumilla on S1-12. However, if a new passenger requests Chattogram → Cumilla `[0,2)`, leg L0 is still occupied by Mr. A, so the request is still rejected.

A request for Chattogram → Feni `[0,1)` or Cumilla → Dhaka `[2,3)` would still be accepted, since those intervals were never affected.

## 2.8 Fare illustration for the example

Assume an authoritative fare table (values are illustrative only):

| Journey | Legs | Fare |
|---|---|---|
| Chattogram → Feni | L0 | 250 |
| Feni → Cumilla | L1 | 180 |
| Cumilla → Dhaka | L2 | 220 |
| Chattogram → Cumilla | L0+L1 | 430 |
| Chattogram → Dhaka | L0+L1+L2 | 650 |
| Feni → Dhaka | L1+L2 | 400 |

The system must use one approved fare basis — either a point-to-point table or a leg-sum/distance rule — not an arbitrary mixture. The choice is unresolved (DBR-14).

For the three passengers on S1-12, total revenue from that one berth on this date is `250 + 180 + 220 = 650`, equal to the full-journey fare in this illustrative table. Whether fares are additive in reality is a domain decision, not an implementation detail.

---

# 3. Seat Availability Rules

## 3.1 Definition of availability

A physical seat `S` on dated journey `D` is available for a requested journey `[i, j)` if:

1. `S` belongs to a coach available on `D`.
2. `S` belongs to the requested seat class.
3. `S` is not subject to an active block (maintenance, staff, quota, or other approved block type).
4. No active reservation of `S` on `D` has an occupancy interval that overlaps `[i, j)`.
5. Any applicable hold has not expired, or has expired and been released.

"Active reservation" excludes cancelled, expired, and failed-payment reservations. Whether waitlisted or RAC reservations consume capacity is unresolved (DBR-15).

## 3.2 Overlap and non-overlap

Two intervals `[a,b)` and `[c,d)` **overlap** if and only if:

```
a < d AND c < b
```

They are **non-overlapping** if:

```
b <= c  OR  d <= a
```

The boundary case `b == c` is the critical one: a passenger alighting at stop `j` and another boarding at stop `j` do not overlap. This is what permits the S1-12 example in Section 2.3.

Equivalent leg-based formulation: two reservations overlap if they share at least one leg. This is usually easier to reason about operationally and easier to test.

## 3.3 Availability computation outline (conceptual)

For a requested journey, the system conceptually:

1. Resolves the dated journey and its ordered stops.
2. Maps origin and destination to sequence numbers `i` and `j`.
3. Reads all active occupancy intervals for each candidate seat on that dated journey.
4. Filters seats whose intervals are disjoint from `[i, j)`.
5. Applies class, block, quota, and preference filters.
6. Returns the count and, where allowed, the list of available seats.

The overlap test and the allocation must be performed together atomically; otherwise two passengers can both be told a seat is available and both book it.

## 3.4 Availability edge cases requiring decisions

| Situation | Issue |
|---|---|
| Train running late | Does a connecting passenger's seat still remain valid? (DBR-12) |
| Seat shared at a halt | Is minimum turnover time required between alighting and boarding? (DBR-10) |
| Hold pending payment | Does a held seat block availability for others? (DBR-16) |
| No-show | At what point is the seat released? (DBR-17) |
| Coach substitution | Are existing seat assignments honoured, remapped, or reallocated? (DBR-08) |
| Partial journey cancellation | Which legs are released? (DBR-18) |
| Quota categories | Do they reserve separate capacity pools? (DBR-19) |
| Overbooking | Is any controlled overbooking permitted? (DBR-20) |

---

# 4. Fare Calculation

## 4.1 Inputs

Fare calculation uses:

- Train and dated journey
- Origin and destination stops
- Seat class
- Authoritative fare data (point-to-point table, distance slab, or leg sum)
- Applicable charges: reservation fee, service charge, tax/VAT
- Applicable concessions (future phase)
- Currency and rounding rules

The client must never supply the amount. The system computes it from authoritative data and stores the computed components with the booking.

## 4.2 Output components

A fare result should be expressed as components, not a single opaque number:

| Component | Purpose |
|---|---|
| Base fare | Core travel charge for the journey and class |
| Reservation/service charge | Non-refundable component, if policy says so |
| Tax | VAT or equivalent |
| Concession | Negative component, where applicable |
| Total payable | Sum of components, rounded per rule |

Component-level breakdown is required because refunds usually return only some components.

## 4.3 Fare stability

A fare shown during search may differ from the fare at payment if rules change between the two events. The system needs an explicit **quote validity** rule: how long a quoted fare is guaranteed and what happens when it expires (DBR-21).

## 4.4 Unresolved fare rules

| ID | Question |
|---|---|
| DBR-14 | Point-to-point fare, distance-based fare, or sum of leg fares? |
| DBR-21 | How long is a quoted fare valid, and does payment reprice? |
| DBR-22 | Exact charge and tax components, and which are refundable? |
| DBR-23 | Rounding and currency minor-unit rules? |
| DBR-24 | Are fares distance-based from track distance, and which distance source is authoritative? |
| DBR-25 | How are child, senior, student, disability, and other concessions defined and verified? |

---

# 5. Booking Lifecycle

## 5.1 Conceptual states

| State | Meaning |
|---|---|
| Quote / hold | Seat temporarily reserved, no payment confirmed |
| Pending payment | Booking created, gateway session initiated |
| Confirmed | Payment validated; ticket is valid |
| Failed / expired | Payment failed or hold timed out |
| Cancelled | Passenger or operator cancelled the journey |
| Refund pending / refunded | Refund requested / completed |

The exact state names are an implementation concern; the domain requirement is that the transitions are explicit and auditable.

## 5.2 Invariants

- A confirmed booking always has a validated payment reference.
- A physical seat never has two overlapping active reservations on the same dated journey.
- A booking's amount equals the server-computed fare at the time of booking.
- A gateway validation reference is applied to at most one booking.
- Seat release and cancellation are one logical operation.

## 5.3 Unresolved booking rules

| ID | Question |
|---|---|
| DBR-13 | Can one booking contain multiple passengers in MVP, and how are seats assigned? |
| DBR-16 | Are seat holds used, and for how long? |
| DBR-26 | What is the booking window (how far in advance)? |
| DBR-27 | What is the PNR format and uniqueness scope? |
| DBR-28 | Is identity proof required at booking, and which documents are accepted? |
| DBR-29 | How many bookings may one passenger make for the same train/date? |
| DBR-30 | Are adjacent or same-coach seats guaranteed for group bookings? |

---

# 6. Cancellation and Refund

## 6.1 Conceptual flow

1. An authorised requester asks to cancel a booking.
2. The system checks eligibility: ownership, booking state, and time before departure.
3. The system applies the cancellation policy to compute the refundable amount.
4. Seats/occupancy intervals are released.
5. A refund request is sent to the payment gateway and its reference recorded.
6. The passenger is notified.
7. An audit record is created.

## 6.2 What the policy must define

| Policy area | Required decision |
|---|---|
| Eligibility | Which booking states and time windows allow cancellation |
| Charge slabs | Cancellation charge by hours/days before departure |
| Non-refundable components | Which fare components are never returned |
| Partial cancellation | Whether one passenger within a booking can be cancelled |
| Operator cancellation | Full refund when the railway cancels the train |
| No-show | Whether any refund is possible after departure |
| Resale of released seat | Whether released capacity may be sold again immediately |
| Refund destination | Original payment method, wallet, or manual settlement |
| Failure handling | Retry and manual fallback when the refund API fails |
| Timing | When the refund is considered complete |

These values are business policy, not technical defaults. They must be supplied by the railway and finance owners before implementation (DBR-31…DBR-35).

---

# 7. Passenger and Ticket Relationships

## 7.1 Conceptual relationships

| Relationship | Cardinality (conceptual) | Notes |
|---|---|---|
| Booking → Passenger | one or many | Depends on DBR-13 |
| Booking → Reservation | one or many | One per seat/passenger |
| Reservation → Physical seat | many-to-one over time | Each seat has many reservations across journeys and dates |
| Physical seat → Dated journey | many-to-many | One seat appears on every date the coach runs |
| Booking → Payment | one-to-many attempts, one successful | Retries must not create duplicate tickets |
| Booking → Refund | zero or many | Partial refunds may occur |
| Passenger → Ticket | one per reservation, conceptually | Delivery format is a policy decision |
| Ticket → Dated journey + origin + destination + seat | many-to-one | These define ticket validity |

## 7.2 Ticket content

A ticket must convey at minimum:

- Booking reference (PNR)
- Train identity and dated journey
- Origin and destination
- Boarding and alighting times
- Coach and seat/berth
- Passenger name
- Fare paid and status
- A verifiable code (QR)

Whether the QR encodes only the PNR or a signed token is a security decision (DBR-36).

## 7.3 Passenger data concerns

- Name and contact must be validated per approved rules (DBR-37).
- Identity proof handling, storage, and retention require policy (DBR-28, DBR-38).
- A passenger profile may be shared across bookings, but ticket issuance is per booking.
- Name correction, ticket transfer, and nominee change are future capabilities.

---

# 8. Worked Example — End-to-End Scenario

1. **Reference data:** Operations loads Subarna Express route CTC(0) → FEN(1) → CMI(2) → DHK(3), with stop times, valid from 2026-12-01 to 2026-12-31, operating Sunday–Friday.
2. **Dated journey:** The system instantiates the schedule for 2026-12-05.
3. **Search:** Mr. A searches Chattogram → Feni for 2026-12-05. The system returns the train, times, fare 250, and available seats including S1-12.
4. **Booking 1:** Mr. A books S1-12 for `[0,1)`, pays, and receives PNR `P1001`.
5. **Booking 2:** Ms. B books S1-12 for Feni → Cumilla `[1,2)`, pays, receives `P1002`.
6. **Booking 3:** Mr. C books S1-12 for Cumilla → Dhaka `[2,3)`, pays, receives `P1003`.
7. **Conflict:** Mrs. D requests Chattogram → Cumilla `[0,2)` on S1-12. The system detects overlap with `P1001` and `P1002` and rejects that seat, offering another seat.
8. **Cancellation:** `P1002` is cancelled. Leg L1 becomes free. A new passenger books Feni → Cumilla on S1-12 successfully.
9. **Audit:** Each booking, payment, cancellation, and refund produces an auditable record linked to the dated journey and seat.

---

# 9. Domain Invariants Summary

1. Stop sequence is authoritative; clock time is not.
2. Inventory is attached to a dated journey, not to a train or template.
3. A journey is a half-open interval `[i, j)`.
4. Two reservations of the same seat overlap if they share at least one leg.
5. Adjacent reservations at a shared stop are allowed unless a turnover rule forbids them.
6. A confirmed booking requires a validated payment.
7. Amounts are server-computed and stored as components.
8. Cancellation releases exactly the legs the reservation occupied.
9. All money and inventory changes are auditable and idempotent.
10. Rake composition, quota, and policy values are external business facts — they must never be guessed by the system.

---

# 10. Relationship to the SRS

| Domain concept | SRS requirement area |
|---|---|
| Station, route, route stop | FR-010…FR-016, BR-01, BR-13 |
| Dated journey | FR-012, FR-021 |
| Coach, class, seat | FR-016, FR-036 |
| Journey segment | FR-030, BR-02, BR-03 |
| Availability | FR-023, FR-031…FR-034 |
| Fare | FR-043, BR-07 |
| Booking / payment | FR-040…FR-056, BR-05, BR-11, BR-12 |
| Cancellation / refund | FR-060…FR-065, BR-06, BR-08 |
| Passenger / ticket | FR-041, FR-044…FR-046 |

---

# 11. Unresolved Railway Business Rules Requiring Explicit Decisions

This is the decision register. Each item requires a named business owner and a written answer before the related design is frozen. The analysis does not propose values.

## 11.1 Network and stops

| ID | Decision required | Owner |
|---|---|---|
| DBR-01 | Authoritative station list, codes, names, and active status | Operations |
| DBR-02 | Can a train identity change route or number during a season? | Operations |
| DBR-03 | How are route/timetable versions managed and applied to dates? | Operations |
| DBR-04 | Which stop types permit boarding and alighting? Are technical stops bookable? | Operations |
| DBR-39 | Are there stations where only alighting or only boarding is allowed? | Operations |

## 11.2 Schedules and dated journeys

| ID | Decision required | Owner |
|---|---|---|
| DBR-05 | Handling of full cancellation, partial cancellation, and rescheduling of a dated journey | Operations |
| DBR-06 | Date attribution for overnight and after-midnight segments | Operations |
| DBR-40 | Days-of-operation rules, including holiday and special schedules | Operations |
| DBR-41 | How actual running delay affects ticket validity and connections | Operations |

## 11.3 Coaches, classes, and seats

| ID | Decision required | Owner |
|---|---|---|
| DBR-07 | Mapping between seat classes and coach types/berth types | Operations |
| DBR-08 | Handling of coach substitution or rake change after tickets are sold | Operations |
| DBR-09 | Complete list of non-passenger blocks (maintenance, staff, VIP, quota) | Operations |
| DBR-42 | Seat numbering rules and whether seat identity is stable across rakes | Operations |
| DBR-43 | Whether window/aisle/side-lower preferences are guaranteed or advisory | Product |

## 11.4 Segments, occupancy, and availability

| ID | Decision required | Owner |
|---|---|---|
| DBR-10 | Minimum turnover/cleaning time between alighting and boarding on the same seat at a stop | Operations |
| DBR-11 | Whether a seat is released at arrival or departure of the alighting stop | Operations |
| DBR-12 | Rights of a boarding passenger when the incoming train is delayed | Operations |
| DBR-15 | Do waitlist/RAC or provisional bookings consume physical seat capacity? | Operations |
| DBR-16 | Are holds used, their duration, and release timing | Product / Engineering |
| DBR-17 | No-show policy and time of automatic seat release | Operations |
| DBR-18 | Exact legs released on partial journey cancellation | Operations |
| DBR-19 | Quota categories and whether each has a separate capacity pool | Operations |
| DBR-20 | Is any controlled overbooking permitted, and under what conditions | Operations / Finance |

## 11.5 Fares

| ID | Decision required | Owner |
|---|---|---|
| DBR-14 | Fare basis: point-to-point table, distance slab, or leg sum | Finance |
| DBR-21 | Quote/hold validity and whether payment can reprice | Finance / Product |
| DBR-22 | Charge and tax components, and which are refundable | Finance |
| DBR-23 | Rounding and minor-unit rules | Finance |
| DBR-24 | Authoritative track-distance source if distance-based | Operations |
| DBR-25 | Concession categories, eligibility, and proof requirements | Operations / Finance |

## 11.6 Booking, cancellation, and refund

| ID | Decision required | Owner |
|---|---|---|
| DBR-13 | Single vs multi-passenger booking; seat assignment for groups | Product |
| DBR-26 | Booking window (maximum and minimum days ahead) | Operations |
| DBR-27 | PNR format, length, and uniqueness scope | Operations |
| DBR-28 | Identity proof requirement and accepted documents | Compliance |
| DBR-29 | Maximum bookings per passenger per train/date | Operations |
| DBR-30 | Guarantee of adjacent or same-coach seats for groups | Product |
| DBR-31 | Cancellation eligibility: states and time windows | Finance / Operations |
| DBR-32 | Cancellation charge slabs and non-refundable components | Finance |
| DBR-33 | Operator-cancellation and no-show refund rules | Finance |
| DBR-34 | Whether released seats may be resold immediately | Operations / Finance |
| DBR-35 | Refund destination, retry, manual fallback, and completion time | Finance |

## 11.7 Passenger, ticket, and security

| ID | Decision required | Owner |
|---|---|---|
| DBR-36 | QR content: plain PNR or signed verification token | Security |
| DBR-37 | Name, contact, and ID field validation rules | Operations / Compliance |
| DBR-38 | Retention and deletion policy for passenger identity documents | Compliance |
| DBR-44 | Who may cancel a booking booked by an agent or another user | Product |
| DBR-45 | Name correction, transfer, and nominee-change policy (future phase) | Operations |

---

## 12. Conclusion

The essential domain insight is that **a seat is a reusable physical resource whose day-level capacity is defined by leg occupancy**, not by a single all-or-nothing booking. The route `Chattogram → Feni → Cumilla → Dhaka` demonstrates this clearly: one berth can validly serve three different passengers across three legs of a single journey.

Everything else — fares, quotas, concessions, holds, cancellations, refunds, and ticket rules — is business policy layered on top of that model. The decision register in Section 11 must be resolved before those layers can be implemented correctly. No schema or code should be written until at least DBR-04, DBR-10, DBR-13, DBR-14, DBR-16, DBR-26, DBR-27, and DBR-31…DBR-35 have written answers.

---

**Approval**

| Role | Name | Signature | Date |
|---|---|---|---|
| Railway Operations Expert | | | |
| Product Owner | | | |
| Finance Representative | | | |
| Engineering Lead | | | |

*End of domain analysis.*
