# Railway Express Tickets

A railway ticket booking system built as a **single Next.js application** (modular monolith): the UI, Route Handler APIs, business logic, and Mongoose database access all live in one codebase.

## Current status of this repository

This review updated **documentation only**. It did not add application code, create models, install dependencies, or change the existing frontend.

The working tree currently contains earlier starter folders that do **not** match the target architecture:

- `client/` — a Next.js starter (frontend only)
- `server/` — a small Express starter with a MongoDB connection
- root `package.json` — contains `cors`, `dotenv`, and `mongodb`

The approved target is one Next.js app at the repository root using `src/` (see `docs/architecture.md`). Consolidating the starter folders is a separate, approval-gated task and is out of scope for this documentation review.

## Documentation

Start with [`docs/README.md`](docs/README.md). It lists the active specification in reading order.

Key documents:

- [`docs/requirements-simple.md`](docs/requirements-simple.md) — MVP requirements, SRS, approved stack, roles, business rules, exclusions, assumptions
- [`docs/architecture.md`](docs/architecture.md) — modular monolith structure
- [`docs/database-design.md`](docs/database-design.md) — MongoDB collections, indexes, transactions
- [`docs/booking-payment-design.md`](docs/booking-payment-design.md) — booking and payment consistency
- [`docs/api-design.md`](docs/api-design.md) — Route Handler endpoints
- [`docs/ui-ux-design.md`](docs/ui-ux-design.md) — screens and components
- [`docs/security.md`](docs/security.md), [`docs/testing.md`](docs/testing.md), [`docs/development-setup.md`](docs/development-setup.md), [`docs/deployment.md`](docs/deployment.md)

`docs/reference/` is a historical archive of an earlier, larger design. See [`docs/reference/README.md`](docs/reference/README.md) for the correction map.

## Approved stack (short version)

| Layer | Choice |
|---|---|
| Frontend | Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, React Hook Form, Zod, Lucide React |
| Backend | Next.js Route Handlers, TypeScript, Mongoose, Better Auth, RBAC |
| Database | MongoDB (transaction-capable, e.g. MongoDB Atlas), Mongoose ODM |
| Services | Resend (email), Bangladesh-compatible payment gateway (**not selected**), Vercel, Git/GitHub |
| Architecture | One Next.js application, modular monolith |

**Forbidden:** PostgreSQL, Prisma, Express.js, Redis, microservices, unnecessary frameworks or services.
