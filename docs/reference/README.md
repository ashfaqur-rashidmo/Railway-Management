# Reference archive — historical design research

> **Status: historical only. Do not implement from these documents.**

These files were produced during an earlier design exercise for a much larger system. They are kept because they contain useful domain research, diagrams, and questions. They are **not** the current plan, and several of their core technology and scope decisions are now rejected.

For the current plan, always use the active documents in `docs/` (start with `docs/requirements-simple.md`).

## Correction map

| Archived document | Useful content to keep | Outdated / rejected content | Replaced by |
|---|---|---|---|
| `architecture.md` | Module-boundary thinking, error taxonomy, request-flow diagrams as *ideas* | Express API, separate Next.js BFF, worker process, PostgreSQL, Prisma, Redis, outbox/dead-letter queue, SSLCommerz, holds, cancellation/refund, 17 ADRs based on those choices | `architecture.md`, `booking-payment-design.md`, `security.md`, `deployment.md` |
| `domain-analysis.md` | Station/train/journey vocabulary, stop-sequence reasoning (as future research), decision register | Segment-based seat reuse (`[i,j)` intervals, multiple passengers on one seat per day), multiple seat classes, quotas, holds, no-shows, cancellation/refunds, unresolved DBR register treated as MVP-blocking | `domain-analysis.md` (simplified one-origin/one-destination model) |
| `srs.md` | Requirement-ID style, validation and error-scenario thinking, acceptance-criteria format | SQLite/PostgreSQL, guest/finance/support/conductor roles, cancellation/refund requirements, SSLCommerz, seat holds, future feature set | `requirements-simple.md`, `api-design.md`, `testing.md` |
| `requirements-analysis.md` | Stakeholder/persona research, NFR thinking | IRCTC-style model, INR, quotas, Tatkal/RAC, agent/TTE actors, PostgreSQL + Redis + outbox, cancellation/refund | `requirements-simple.md` |
| `project-charter.md` | Goal/KPI/risk thinking | Journey-segment reuse as core capability, SQLite→PostgreSQL migration plan, SSLCommerz, cancellation/refund objective, extra stakeholders/phases | `requirements-simple.md`, `deployment.md` |
| `user-story-backlog.md` | Story-point/acceptance-criteria habits | NestJS, Prisma, PostgreSQL, Redis holds, 5-minute TTL, TTE/agent/RAC stories, multi-PSP, refund stories | `requirements-simple.md`, `testing.md` |
| `step-by-step.md` | Ordering idea: auth → search → booking → payment → ticket | SQLite/Prisma schema, bcrypt/jose custom auth, SSLCommerz endpoints and credentials, cancel/refund step, localtunnel, Vercel PostgreSQL migration note | `development-setup.md`, `booking-payment-design.md`, `api-design.md` |
| `design/step-by-step-prompts.md` | Prompt-playbook format, design-gate discipline, diagram conventions | Global Preamble stack (Express, PostgreSQL, Prisma, Redis, OpenAPI, Vitest/Playwright, Docker), segment-overlap invariant, refund/cancellation/Redis/outbox prompts | Active specification in `docs/` |

## Decisions that must NOT be imported from the archive

1. PostgreSQL, Prisma, Express.js, Redis, or any separate backend/worker service.
2. SSLCommerz-specific session, IPN, validation, or refund endpoints. The gateway is **not selected**; see assumption A-05 in `requirements-simple.md`.
3. Temporary seat holds, hold-expiry workers, fencing tokens, or Redis atomic locks. The MVP has **no holds**.
4. Segment-based seat reuse and multiple passengers on one physical seat per day. The MVP assumption is **one origin and one destination per scheduled journey** (A-01).
5. Multiple seat classes, quotas, waitlists/RAC, concessions, agent accounts, or conductor/TTE verification.
6. Cancellation, refunds, or automatic refund handling.
7. Roles other than Passenger, Operator, and Admin.
8. SQLite as a development shortcut. MongoDB is the only database; it must support transactions.

## How to use this archive safely

Read it for **questions worth asking** and **diagrams worth adapting**, then check every statement against `docs/requirements-simple.md`. If a historical document and an active document disagree, the active document is correct by definition.
