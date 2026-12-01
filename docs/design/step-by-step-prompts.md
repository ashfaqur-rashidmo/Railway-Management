# Step-by-Step Design Prompts — Railway Express Tickets

| Field | Value |
|---|---|
| Document | Prompt Playbook v1.0 |
| Date | 30 November 2026 |
| Purpose | A sequence of copy-paste prompts that take the project from open decisions to a fully designed application |
| Output folder | `docs/design/` |
| Related documents | `docs/project-charter.md`, `docs/requirements-simple.md`, `docs/srs.md`, `docs/domain-analysis.md`, `docs/architecture.md` |

---

## How to use this file

1. Work through the prompts **in order**. Each step has a gate — do not proceed until its output exists and is approved.
2. Paste one prompt at a time into your AI assistant. Attach or reference the documents listed in the context pack.
3. Prepend the **Global Preamble** below to every prompt, or keep it as a persistent instruction in your assistant's project context.
4. Do **not** skip Phase 1. The domain analysis contains 45 unresolved business rules; guessing them will corrupt every later design.
5. Save each output with the exact filename shown. This creates a design trail that is reviewable.
6. Implementation prompts (Phase 11+) are optional until the design phases are signed off.

---

## Global Preamble — include in every prompt

```text
PROJECT: Railway Express Tickets — a railway reservation system.
STACK (fixed): Frontend Next.js + TypeScript + Tailwind + shadcn/ui; Backend Node.js + Express + TypeScript; PostgreSQL + Prisma; Redis for holds/cache; REST + OpenAPI; Vitest + Playwright; Docker + GitHub Actions; modular monolith.

GROUND RULES:
- Read these project documents before answering: docs/project-charter.md, docs/requirements-simple.md, docs/srs.md, docs/domain-analysis.md, docs/architecture.md.
- NEVER invent a business rule, fare value, refund slab, hold duration, quota rule, PNR format, or booking window. If it is unresolved, list it as an open question with a named owner and a blocking impact.
- Journey-based seat rule is authoritative: a journey is [originSequence, destinationSequence); two reservations of the same seat conflict only if they share a leg; boundary sharing at a stop is allowed unless a rule says otherwise.
- Use Mermaid for all diagrams.
- Do NOT write implementation code unless the step explicitly asks for it.
- Write the output to the exact file path given in the prompt.
```

---

# Phase 0 — Establish Context

### Prompt 1 — Build the context pack

```text
[GLOBAL PREAMBLE]

Act as a senior product manager. Read all five project documents. Produce docs/design/00-context-summary.md containing:
1. A one-paragraph project definition.
2. A table of all decisions already made (stack, scope, phasing, architecture).
3. A consolidated list of every unresolved decision from the SRS (OQ-01…OQ-26) and the domain analysis (DBR-01…DBR-45), grouped by owner.
4. A list of contradictions or ambiguities you find between the documents.
5. A recommended order for resolving the decisions, with reasoning.

Do not propose answers to the open questions. Only organise them.
```

**Done when:** `00-context-summary.md` exists and stakeholders agree with the grouped decision list.

---

# Phase 1 — Resolve Business Decisions (critical gate)

### Prompt 2 — Decision workshop: network, schedules, seats

```text
[GLOBAL PREAMBLE]

Act as a railway operations domain expert. Using docs/design/00-context-summary.md, produce docs/design/01-decisions-network.md.

For every open question owned by Operations about stations, routes, stop types, schedules, dated journeys, coaches, seat classes, berth types, and rake substitution (DBR-01…DBR-09, DBR-39…DBR-43), create a decision form with:
- The question in plain language.
- Two or three realistic options with operational consequences.
- The information needed to choose.
- The named owner and a due date placeholder.
- A "Decision" field left as TBD.

Then state which design activities are blocked until each decision is made. Do not choose an option.
```

### Prompt 3 — Decision workshop: occupancy, fares, cancellation

```text
[GLOBAL PREAMBLE]

Act as a railway commercial and finance domain expert. Produce docs/design/02-decisions-commercial.md.

Create decision forms for every unresolved question about seat holds, no-shows, turnover time, quotas, overbooking, fare basis, fare components, rounding, concessions, booking window, PNR format, cancellation eligibility, refund slabs, non-refundable components, operator cancellation, no-show refunds, and refund failure handling (DBR-10…DBR-38, DBR-44…DBR-45, OQ-07…OQ-10, OQ-18…OQ-26).

For each: question, realistic options, financial/customer impact, owner, decision = TBD.
Add a section listing the minimum set of decisions required before the database schema can be designed.
Do not invent values.
```

### Prompt 4 — Freeze the decision log

```text
[GLOBAL PREAMBLE]

Act as the project manager. The business owners have now supplied answers (paste their answers after this prompt). Produce docs/design/03-decision-log.md.

For each decision: ID, final answer, owner, date, which earlier documents it supersedes, and which design artefacts must be updated. Add a table showing remaining TBD items and their impact on MVP.

Business owners' answers:
[PASTE ANSWERS HERE]
```

**Done when:** every MVP-blocking decision has an answer; remaining TBD items are explicitly deferred to a future phase.

---

# Phase 2 — Freeze Requirements

### Prompt 5 — Reconcile and freeze the SRS

```text
[GLOBAL PREAMBLE]

Act as a senior business analyst. Using docs/srs.md and docs/design/03-decision-log.md, produce docs/design/04-srs-frozen.md.

- Replace every TBD business rule in the SRS with the approved decision and cite the decision ID.
- Remove or mark as Future any requirement whose decision was deferred.
- Keep all requirement IDs stable (FR-, NFR-, BR-, VAL-, ERR-, AC-, OQ-).
- Add a "Changes from v1.0" table.
- Keep the [M] / [C] / [F] priority markers.
```

### Prompt 6 — Define MVP acceptance test catalogue

```text
[GLOBAL PREAMBLE]

Act as a QA lead. Using docs/design/04-srs-frozen.md, produce docs/design/05-acceptance-catalogue.md.

Convert every acceptance criterion AC-01…AC-11 into a test catalogue with: test ID, linked FR, given/when/then steps, test level (unit / integration / E2E), data needed, and expected result. Add explicit test cases for:
- Two non-overlapping segments on one seat succeeding.
- An overlapping segment being rejected.
- Two concurrent requests for the same seat producing exactly one winner.
- Duplicate gateway callback producing no state change.
- Amount mismatch being rejected.

Do not write test code.
```

**Done when:** the catalogue covers all MVP acceptance criteria and the critical concurrency/payment cases.

---

# Phase 3 — Domain Design

### Prompt 7 — Detailed domain model

```text
[GLOBAL PREAMBLE]

Act as a domain-driven-design practitioner. Produce docs/design/06-domain-model.md.

Define:
1. Bounded contexts and the ubiquitous language for each.
2. Aggregates with their invariants and aggregate roots.
3. Entities and value objects (conceptual only, no database schema).
4. Domain events emitted by each aggregate.
5. The full booking state machine and payment state machine as Mermaid state diagrams.
6. A glossary that maps domain terms to the existing domain-analysis vocabulary.

Pay special attention to: DatedJourney, JourneySegment, SeatOccupancy, Reservation, Booking, Payment, Refund, Passenger, Ticket.
```

### Prompt 8 — Concurrency and correctness design

```text
[GLOBAL PREAMBLE]

Act as a senior backend engineer specialising in high-contention systems. Produce docs/design/07-concurrency-design.md.

Describe in detail:
1. The exact protocol for acquiring a seat hold in Redis and committing the reservation in PostgreSQL.
2. How the database uniqueness constraint acts as the final authority.
3. Fencing tokens and stale-hold prevention.
4. What happens on Redis failure, PostgreSQL failure, and partial failure.
5. How hold expiry and cancellation release occupancy.
6. A Mermaid sequence diagram of the happy path and one of the conflict path.
7. The invariants that must hold after every operation.

Do not write code. Use pseudocode only where a protocol cannot be expressed in prose.
```

**Done when:** the design can be reviewed by an engineer without asking how a double-booking is prevented.

---

# Phase 4 — Product and UX Design

### Prompt 9 — Information architecture and journeys

```text
[GLOBAL PREAMBLE]

Act as a senior product designer. Produce docs/design/08-information-architecture.md.

Include:
1. A sitemap as a Mermaid diagram covering guest, passenger, admin, and finance areas.
2. The primary user journeys as numbered steps with decision points: search, book, pay, view ticket, cancel, admin reference data entry, reconciliation.
3. A screen inventory: screen name, purpose, user role, key data, primary action, error states.
4. Content and copy principles for status messages and payment failure language.
5. Accessibility requirements derived from the SRS.
```

### Prompt 10 — Visual design system and wireframes

```text
[GLOBAL PREAMBLE]

Act as a visual designer. Use the frontend-design skill guidance for distinctive, intentional design — avoid generic templated defaults.

Produce docs/design/09-design-system.md with:
1. A design direction statement (mood, typography, colour, density, motion).
2. A token set: colours, type scale, spacing, radii, shadows, semantic status colours.
3. Component inventory mapped to shadcn/ui primitives, noting which need customisation.
4. Low-fidelity wireframes in Mermaid or ASCII for: home/search, results, seat selection, checkout, payment return, ticket, booking history, admin schedule editor.
5. Responsive behaviour rules for mobile and desktop.
6. Accessibility checks for each key component.

Do not write code.
```

### Prompt 11 — Interaction and error-state design

```text
[GLOBAL PREAMBLE]

Act as a UX writer and interaction designer. Produce docs/design/10-interaction-design.md.

For each error scenario ERR-01…ERR-18 in the frozen SRS, define:
- The exact user-facing message.
- The visual treatment (inline, toast, full-page).
- The recovery action offered.
- Whether the event is logged or audited.

Also define loading, empty, and success states for every screen in the screen inventory.
```

**Done when:** the design covers happy paths and every failure state, with no missing copy.

---

# Phase 5 — API and Data Design

### Prompt 12 — REST API contract

```text
[GLOBAL PREAMBLE]

Act as an API architect. Produce docs/design/11-api-design.md.

Define the complete MVP REST surface: resource names, paths, methods, request/response shapes, status codes, headers (including Idempotency-Key and correlation ID), pagination, filtering, and versioning strategy.
Include as Mermaid sequence diagrams: search, booking creation, payment initiation, IPN callback, cancellation.
Define a stable error response schema and map every error category to HTTP status codes.
Separate public endpoints, BFF-only endpoints, and the gateway callback endpoint.
Do not write implementation code; describe contracts in prose and tables.
```

### Prompt 13 — Logical data model

```text
[GLOBAL PREAMBLE]

Act as a principal data architect. Produce docs/design/12-data-model.md.

Using the frozen domain model and decisions, define:
1. An entity-relationship diagram in Mermaid.
2. Each entity with its attributes, keys, and relationships (logical level, not physical DDL).
3. Which module owns each entity.
4. All uniqueness constraints that protect business invariants — especially seat occupancy, booking PNR, gateway validation reference, and idempotency keys.
5. Indexing strategy for search and availability queries.
6. Retention and archival rules for bookings, payments, and audit events.
7. Migration strategy for adding new fare and cancellation policy values.

Do not generate SQL DDL.
```

### Prompt 14 — Cache and Redis design

```text
[GLOBAL PREAMBLE]

Act as a backend architect. Produce docs/design/13-cache-design.md.

Define:
1. Every Redis key namespace, its value shape, TTL, and owner module.
2. Seat hold keys, availability snapshot keys, rate-limit counters, idempotency markers, and outbox deduplication markers.
3. Cache invalidation rules on booking, cancellation, and schedule change.
4. Behaviour on Redis restart, eviction, and outage.
5. A table of consistency guarantees: what may be stale and what must never be stale.

Do not write code.
```

**Done when:** API and data designs are consistent with the concurrency protocol and module ownership.

---

# Phase 6 — Security and Operations Design

### Prompt 15 — Threat model and security design

```text
[GLOBAL PREAMBLE]

Act as an application security architect. Produce docs/design/14-security-design.md.

Include:
1. A trust-boundary diagram in Mermaid.
2. STRIDE-style threat analysis for: registration, booking, payment callback, admin override, ticket viewing.
3. Controls for each threat, mapped to SRS security requirements.
4. Authentication and session lifecycle, including token storage in the BFF.
5. Authorization matrix enforcement points.
6. Callback verification and replay prevention.
7. Data classification, masking, retention, and audit requirements.
8. A pre-launch security checklist.
```

### Prompt 16 — Observability and operations design

```text
[GLOBAL PREAMBLE]

Act as a platform architect. Produce docs/design/15-operations-design.md.

Include:
1. Metrics, logs, traces, and alerts required for the booking path.
2. A dashboard specification: search latency, seat conflict rate, hold expiry rate, callback latency, outbox lag, payment validation failures, booking conversion.
3. Alert thresholds and escalation.
4. Backup, restore, and disaster recovery plan with RPO/RTO.
5. Runbooks for: gateway outage, Redis outage, stuck payments, refund failure, schedule data error.
6. Deployment and rollback procedure.
```

**Done when:** an on-call engineer could operate the system from this document.

---

# Phase 7 — Implementation Planning

### Prompt 17 — Work breakdown and delivery plan

```text
[GLOBAL PREAMBLE]

Act as an engineering manager. Produce docs/design/16-delivery-plan.md.

Break the MVP into a ordered list of pull requests or work packages. For each: goal, modules touched, design documents referenced, dependencies, test requirements, and definition of done.
Group them into sprints of two weeks. Include a critical path and identify which items can be parallelised.
Include a risk register with mitigations and an explicit "do not start until" column for dependency-gated items.
Do not write implementation code.
```

### Prompt 18 — Repository and coding standards

```text
[GLOBAL PREAMBLE]

Act as a staff engineer. Produce docs/design/17-engineering-standards.md.

Define:
1. Repository structure for frontend, backend, shared contracts, and worker.
2. Folder conventions inside each backend module (interface, application, domain, infrastructure).
3. Naming conventions for commands, queries, events, and tests.
4. TypeScript configuration and strictness rules.
5. Linting, formatting, dependency-boundary checks, and CI gates.
6. Code review checklist focused on the architectural invariants.
7. Git branching and release tagging convention.

Do not create source files.
```

**Done when:** the team can start work without debating structure or conventions.

---

# Phase 8 — Guided Implementation Prompts (optional)

> Only use these after Phases 0–7 are signed off. Each prompt asks the assistant to implement one vertical slice and verify it.

### Prompt 19 — Scaffold the solution

```text
[GLOBAL PREAMBLE — but implementation IS allowed for this prompt]

Implement the repository structure defined in docs/design/17-engineering-standards.md.
Create the Next.js frontend app, Express backend app, worker process, shared OpenAPI contract package, Docker Compose for local development, and GitHub Actions pipeline skeleton.
Add health endpoints and a smoke test only. Do not implement business features yet.
After implementation, list every file created and run the available checks.
```

### Prompt 20 — Implement Identity module

```text
[GLOBAL PREAMBLE — implementation allowed]

Implement the Identity module per docs/design/11-api-design.md and docs/design/06-domain-model.md.
Cover registration, login, logout, session handling through the BFF, RBAC middleware, and passenger profiles.
Include Vitest module tests and integration tests from docs/design/05-acceptance-catalogue.md.
Do not touch other modules. Report which acceptance criteria are satisfied.
```

### Prompt 21 — Implement Reference Data and Search

```text
[GLOBAL PREAMBLE — implementation allowed]

Implement Reference Data and Search modules per the data model and API design.
Include train, station, route stop, schedule, coach, seat management, bulk import with per-row validation, journey search, and fare quoting through the Fare & Policy module interface.
Respect module ownership: do not read Inventory tables from Search.
Add tests for stop-sequence validation and search edge cases.
```

### Prompt 22 — Implement Inventory and concurrency

```text
[GLOBAL PREAMBLE — implementation allowed]

Implement the Inventory module following docs/design/07-concurrency-design.md exactly.
Cover segment overlap detection, Redis atomic holds, PostgreSQL uniqueness guard, fencing tokens, hold expiry worker, and seat release on cancellation.
Add the three critical tests: non-overlapping success, overlapping rejection, and concurrent single-winner.
Report how each invariant in docs/design/07-concurrency-design.md is enforced.
```

### Prompt 23 — Implement Booking, Payment, and IPN

```text
[GLOBAL PREAMBLE — implementation allowed]

Implement Booking and Payment modules per the API design, domain model, and security design.
Cover booking creation with idempotency, PNR generation, server-computed fare snapshot, gateway session initiation, IPN handling, gateway validation, idempotent callbacks, amount/currency checks, and booking confirmation via the orchestration layer.
Add tests for duplicate callbacks, amount mismatch, and validation outage.
Do not implement refunds yet.
```

### Prompt 24 — Implement Cancellation and Refund

```text
[GLOBAL PREAMBLE — implementation allowed]

Implement Cancellation and Refund using the approved policy configuration from docs/design/03-decision-log.md.
Cover eligibility checks, refund computation from fare components, seat release through Inventory, gateway refund initiation, refund status tracking, audit events, and notification outbox records.
Add tests from the acceptance catalogue for cancellation.
```

### Prompt 25 — Implement frontend screens

```text
[GLOBAL PREAMBLE — implementation allowed]

Implement the frontend screens from docs/design/08-information-architecture.md and the design system in docs/design/09-design-system.md.
Use Next.js App Router, Tailwind, and shadcn/ui. Implement the interaction and error states from docs/design/10-interaction-design.md.
Ensure the browser talks only to the BFF and never holds tokens in local storage.
Add Playwright tests for the primary passenger journey and the critical error states.
```

### Prompt 26 — Implement admin, audit, and reporting

```text
[GLOBAL PREAMBLE — implementation allowed]

Implement Administration, Audit & Reporting modules: reference-data maintenance screens, booking lookup, controlled overrides with mandatory reasons, audit event capture, reconciliation report, and basic sales reports.
Ensure finance-only operations are enforced server-side.
Add tests for override auditing and reconciliation.
```

**Done when:** all MVP acceptance criteria in `docs/design/05-acceptance-catalogue.md` pass.

---

# Phase 9 — Verification and Launch

### Prompt 27 — End-to-end sandbox verification

```text
[GLOBAL PREAMBLE — implementation allowed]

Using docs/design/05-acceptance-catalogue.md, produce docs/design/18-verification-report.md (or run the tests if the application exists).
Map every acceptance criterion to a passing test, a failing test, or "not implemented".
Include results for the concurrency, payment idempotency, amount mismatch, and ownership tests.
List any open Sev-1/Sev-2 issues with owners.
```

### Prompt 28 — Launch readiness review

```text
[GLOBAL PREAMBLE]

Act as a release manager. Produce docs/design/19-launch-checklist.md using the charter success criteria, the security checklist, and the operations runbooks.
Include: production configuration, DNS/TLS, public callback URLs, merchant panel IPN registration, secrets, backups, monitoring, rollback plan, support handover, and go/no-go sign-off table.
Do not mark anything complete without evidence.
```

### Prompt 29 — Post-launch design review

```text
[GLOBAL PREAMBLE]

Act as a principal architect. Produce docs/design/20-post-launch-review.md.
Analyse which architecture assumptions held, which ADRs need revision, what the production metrics show about scaling triggers, and which Future requirements should be promoted to the next release.
Recommend changes with evidence. Do not rewrite existing ADRs — propose superseding ones.
```

---

## Output index (expected files)

| File | Phase | Content |
|---|---|---|
| `00-context-summary.md` | 0 | Decisions, open questions, contradictions |
| `01-decisions-network.md` | 1 | Operations decision forms |
| `02-decisions-commercial.md` | 1 | Finance/commercial decision forms |
| `03-decision-log.md` | 1 | Frozen decisions |
| `04-srs-frozen.md` | 2 | Reconciled SRS |
| `05-acceptance-catalogue.md` | 2 | Test catalogue |
| `06-domain-model.md` | 3 | Aggregates, events, state machines |
| `07-concurrency-design.md` | 3 | Seat allocation protocol |
| `08-information-architecture.md` | 4 | Sitemap, journeys, screen inventory |
| `09-design-system.md` | 4 | Visual design and wireframes |
| `10-interaction-design.md` | 4 | Error states and copy |
| `11-api-design.md` | 5 | REST contracts and flows |
| `12-data-model.md` | 5 | Logical ERD and constraints |
| `13-cache-design.md` | 5 | Redis namespaces and invalidation |
| `14-security-design.md` | 6 | Threat model and controls |
| `15-operations-design.md` | 6 | Metrics, DR, runbooks |
| `16-delivery-plan.md` | 7 | Work packages and sprints |
| `17-engineering-standards.md` | 7 | Structure and conventions |
| `18-verification-report.md` | 9 | Acceptance results |
| `19-launch-checklist.md` | 9 | Go/no-go checklist |
| `20-post-launch-review.md` | 9 | Retrospective and ADR revisions |

---

## Rules that never change

- Never fill a TBD business rule with a guess.
- Never write application code during design phases.
- Never let a module read another module's data directly.
- Never trust the browser or an IPN payload for payment confirmation.
- Never allow a seat to be occupied twice on the same leg of a dated journey.
- Every prompt output must be saved inside `docs/design/` with the filename specified.
