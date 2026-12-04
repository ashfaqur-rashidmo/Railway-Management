# Testing strategy

| Field | Value |
|---|---|
| Project | Railway Express Tickets |
| Document | Testing |
| Version | 1.0 |
| Date | 2026-12-03 |
| Status | Active — aligns with `requirements-simple.md` |
| Note | Tooling is not fixed by this specification (assumption A-07). No test dependencies are added by this documentation review. |

---

## 1. Test levels

| Level | Focus | Examples |
|---|---|---|
| Unit | Pure business rules | Capacity ≤ 100, distinct seat validation, role-permission helpers, Zod schemas |
| Integration | Route Handlers + MongoDB (transaction-capable test database) | Booking creation, seat allocation, callback idempotency, role scoping |
| End-to-end (browser) | Complete user journeys | Register → search → book → pay (test provider) → ticket; dashboards |
| Concurrency | Race conditions | Two passengers requesting the same seat; multi-seat partial failure |

A test framework may be chosen during implementation, but adding it requires normal dependency approval. The choice is not part of this documentation task.

---

## 2. Critical tests (must exist)

These protect the business rules. Each test maps back to `requirements-simple.md`.

| ID | Test | Expected result | Rule |
|---|---|---|---|
| T-01 | Register and log in; session survives refresh | Authenticated session works | FR-01 |
| T-02 | Access another role's page/endpoint | Denied (401/403/neutral 404) | FR-02 |
| T-03 | Passenger opens another passenger's booking/ticket | Denied | Ownership |
| T-04 | Operator queries unassigned train | Denied / not found | BR-06 |
| T-05 | Admin manages users, roles, operators, trains, stations | Allowed globally | BR-07 |
| T-06 | Create journey with capacity 101 | Rejected | BR-01 |
| T-07 | Same train, two different dates | Two independent inventories | BR-04 |
| T-08 | Search by origin/destination/date | Correct journeys with availability | FR-06, FR-07 |
| T-09 | Two concurrent bookings for the same seat | At most one confirmed; loser gets conflict | BR-11 |
| T-10 | Multi-seat booking where one seat is taken | **No** seats allocated, booking unconfirmed | BR-10 |
| T-11 | Booking created without payment | Status `AWAITING_PAYMENT`, zero allocations | BR-16 |
| T-12 | Unverified callback attempts to confirm | Booking remains unconfirmed | BR-08, BR-09 |
| T-13 | Replayed callback with same provider reference | No second payment/confirmation | BR-14 |
| T-14 | Callback amount/currency mismatch | Not confirmed; recorded failure | Section 6 of booking-payment-design.md |
| T-15 | Payment succeeded, allocation fails | Payment recorded, failure recorded, manual-refund flag, no ticket, no refund call | BR-15 |
| T-16 | Confirmed booking ticket and Resend email | Ticket exists, email recorded | FR-11, FR-12 |
| T-17 | Dashboard scoping | Passenger/Operator/Admin see only allowed data | FR-13–FR-15 |
| T-18 | Excluded features absent | No cancel/refund/hold/waitlist/class/limit endpoints or UI | Section 6 of requirements-simple.md |

---

## 3. Test data guidance

- Seed stations, trains, journeys, and operator assignments in the test database.
- Use a transaction-capable MongoDB instance; otherwise transaction tests cannot run (BR-12).
- For payment tests, use a test/mock provider adapter until the real provider is selected (A-05). Never use live credentials in tests.
- Reset allocation and payment collections between tests to avoid cross-test interference.

---

## 4. Acceptance gate

The MVP is ready for review only when:

1. Every test in section 2 passes.
2. The concurrency tests (T-09, T-10) are proven against a transaction-capable MongoDB deployment.
3. The idempotency test (T-13) and allocation-failure test (T-15) pass.
4. No test exercises an excluded feature.

---

## 5. Traceability

| Feature area | Tests |
|---|---|
| Auth & RBAC | T-01 … T-05 |
| Trains / stations / journeys | T-05 … T-08 |
| Booking & availability | T-08 … T-11 |
| Payment & confirmation | T-12 … T-15 |
| Ticket & email | T-16 |
| Dashboards | T-17 |
| Scope control | T-18 |
