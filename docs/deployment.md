# Deployment

| Field | Value |
|---|---|
| Project | Railway Express Tickets |
| Document | Deployment |
| Version | 1.0 |
| Date | 2026-12-03 |
| Status | Active — aligns with `requirements-simple.md` |
| Note | Deployment design only; no deployment configuration is created by this review |

---

## 1. Deployment model

| Component | Target |
|---|---|
| Application | One Next.js app deployed on **Vercel** (frontend + Route Handlers in one deployment) |
| Database | **MongoDB Atlas** or another compatible transaction-capable MongoDB deployment |
| Email | **Resend** with a verified sending domain |
| Payments | Bangladesh-compatible provider — **not selected yet** (A-05) |
| Source control | Git / GitHub; Vercel deploys from the repository |

There is no separate backend deployment, no container orchestration, no worker, no Redis, and no message broker.

---

## 2. Environment configuration

Set all secrets in the Vercel project environment (production/preview), never in source code and never as `NEXT_PUBLIC_*`:

- `MONGODB_URI` — must point to a replica set / Atlas cluster so transactions work.
- `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` — authentication.
- `RESEND_API_KEY`, `EMAIL_FROM` — email.
- `PAYMENT_PROVIDER_*` — only after the gateway is selected; includes credentials and the public callback URL registered with the provider.

The callback endpoint (`POST /api/payments/callback`) must be publicly reachable by the provider and served over HTTPS (Vercel provides TLS).

---

## 3. Database readiness

Before go-live:

1. Confirm the cluster supports multi-document transactions.
2. Confirm indexes from `database-design.md` exist, especially the unique compound index `(journeyId, seatNumber)` and unique `payments.providerReference`.
3. Confirm backups are enabled at the MongoDB level.
4. Use a dedicated database user with least-privilege access for the application.

---

## 4. Build and release flow

1. Push to GitHub; Vercel builds the Next.js app.
2. Run lint, typecheck, and the agreed test suite before release.
3. Deploy the single application; no separate API or worker deployment exists.
4. Verify health: home page loads, login works, search returns journeys.
5. Rollback by redeploying the previous Vercel deployment; Mongoose collections are additive by design in the MVP (no destructive migrations).

---

## 5. Go-live checklist

- [ ] Single Next.js app builds and runs on Vercel.
- [ ] MongoDB Atlas (or equivalent) is transaction-capable and reachable.
- [ ] Required indexes exist, including the seat-allocation unique compound index.
- [ ] Better Auth secret and URL configured; three roles enforced server-side.
- [ ] Resend domain verified; confirmation email tested.
- [ ] Payment provider selected and approved; credentials and callback URL configured (pending A-05).
- [ ] Callback verification and replay tests pass.
- [ ] Concurrency and all-or-nothing allocation tests pass.
- [ ] No excluded feature (cancellation/refund/holds/waitlist/classes/limits) is deployed.
- [ ] Admin dashboard can view all bookings/payments and flagged manual-refund cases.

---

## 6. Operational notes

- Admin monitors platform activity through the Admin dashboard; flagged cases (`manualRefundRequired`) are handled **manually** by staff — there is no automatic refund job or endpoint.
- Application logs stay server-side; never log secrets, credentials, or full personal identifiers.
- Email failures are recorded in `emaillogs` and visible for admin review; confirmation does not depend on email delivery.
- Scaling is vertical/platform-managed through Vercel and MongoDB Atlas. Do not introduce caching, queues, or service splitting in the MVP.
