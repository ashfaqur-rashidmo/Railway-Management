# Documentation — Railway Express Tickets

This folder contains the **active project specification** and a `reference/` archive of earlier design research.

> **Rule:** the active documents below are the single source of truth. If a reference document disagrees with them, the active document wins.

## Active specification — read in this order

| # | Document | Covers |
|---|---|---|
| 1 | `requirements-simple.md` | MVP requirements and SRS, approved stack, roles, business rules, exclusions, assumptions |
| 2 | `domain-analysis.md` | Simplified domain model for the one-origin/one-destination MVP |
| 3 | `architecture.md` | Modular monolith structure, module boundaries, request flow |
| 4 | `database-design.md` | MongoDB collections, Mongoose ownership, indexes, transactions |
| 5 | `booking-payment-design.md` | Booking lifecycle, seat allocation, payment callback, failure handling |
| 6 | `api-design.md` | Next.js Route Handler endpoints, validation, error responses |
| 7 | `ui-ux-design.md` | Route groups, screens, components, forms, dashboards |
| 8 | `security.md` | Authentication, RBAC, ownership, secrets, callback safety |
| 9 | `testing.md` | Test levels and the critical invariant tests |
| 10 | `development-setup.md` | Local setup, environment variables, repo layout |
| 11 | `deployment.md` | Vercel, MongoDB Atlas, secrets, go-live checklist |

## Approved stack (summary)

| Layer | Approved choice |
|---|---|
| Frontend | Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, React Hook Form, Zod, Lucide React |
| Backend | Next.js Route Handlers, TypeScript, server-side business logic, Mongoose, Better Auth, RBAC |
| Database | MongoDB (Atlas or compatible, transaction-capable), Mongoose ODM |
| Services | Resend (email), payment gateway compatible with Bangladesh (**not selected yet**), Vercel, Git/GitHub |
| Architecture | One Next.js application, modular monolith |

**Forbidden:** PostgreSQL, Prisma, Express.js, Redis, microservices, unnecessary backend frameworks or external services.

## Current repository state (reviewed 2026-12-03)

- The committed history contains only an early requirement-discovery commit and a basic TypeScript server scaffold.
- The working tree currently contains an untracked `client/` (Next.js starter) and `server/` (Express starter), plus a root `package.json` with `cors`, `dotenv`, and `mongodb`.
- That split-starter state **does not match the approved modular monolith**. The active documents describe the **target** architecture (a single Next.js app using `src/`).
- This documentation review changed **only Markdown files**. No application code, models, dependencies, or frontend implementation were added or changed.
- Consolidating `client/` and `server/` into the single target application requires separate approval and is out of scope for this documentation task.

## Historical reference archive

`reference/` keeps the earlier drafts so useful research is not lost. They are **not implementation instructions**:

- `reference/README.md` lists exactly which decisions in each archived document are outdated and which active document replaces them.
- Topics such as PostgreSQL, Prisma, Express, Redis, SSLCommerz-specific flows, seat holds, segment-based seat reuse, cancellation/refunds, and extra roles are historical only.
