# Simple Requirements — Railway Ticket Booking (Next.js + SSLCommerz)

> This is the document to follow. The earlier `requirements-analysis.md` and `user-story-backlog.md` are background reading only — ignore their complexity.

| Field | Value |
|---|---|
| Version | 1.0 |
| Date | 2026-11-30 |
| Goal | Get a working booking system in the shortest time, then improve it |

---

## 1. What we are building (one sentence)

A website where a passenger logs in, searches trains, picks a seat, pays with SSLCommerz, and gets a ticket — plus a page to see their bookings.

---

## 2. Decisions already made

| Decision | Choice | Why |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | One app for UI + API, no separate backend |
| Database | **SQLite** (via Prisma) for now | Zero setup. Switch to PostgreSQL later by changing one line |
| Login | **Email + password** | Simplest thing that works |
| Payments | **SSLCommerz sandbox** (Bangladesh, BDT) | Test now, live credentials later |
| Architecture | **One Next.js app + route handlers** | No microservices, no queues, no Kafka |
| Currency | BDT only | Matches SSLCommerz |

**Deployment note:** SQLite needs a persistent disk. It is fine locally and on a VPS. If you deploy to Vercel, switch Prisma to PostgreSQL/Neon before going live.

---

## 3. Users (only 3)

| User | What they do |
|---|---|
| **Guest** | Search trains and see seats/fares. Cannot book until logged in. |
| **Passenger** | Register, log in, book, pay, see tickets, cancel. |
| **Admin** | Add trains and seats, see all bookings. (Only if time permits in v1.) |

No agents, no conductors, no waitlists, no quotas in this version.

---

## 4. Features in the first release (7 only)

| # | Feature | Done when |
|---|---|---|
| F1 | Register / login / logout | Email + password works, session survives refresh |
| F2 | Search trains | User enters from, to, date → sees a list of trains with times and fares |
| F3 | Pick a seat | User sees seat numbers, available seats are selectable, taken seats are not |
| F4 | Book + pay | Confirm creates an order; SSLCommerz payment completes; order becomes CONFIRMED |
| F5 | E-ticket | User sees a ticket page with PNR, train, seat, passenger, and a QR code |
| F6 | My bookings | Logged-in user sees their own bookings with status |
| F7 | Cancel + refund | User cancels a confirmed ticket; SSLCommerz refund is requested (optional in v1, do after F1–F6 work) |

**Rule:** F1–F6 must work end-to-end before starting F7.

---

## 5. Not in this release

- Quotas, Tatkal, RAC/waitlist, berth preferences, concessions
- Admin roles beyond a simple flag, agent accounts, TTE check-in app
- Multi-PSP, wallets, bKash direct, EMI, instalments
- PDF download (ticket page + QR is enough for v1)
- Notifications by SMS/push (email only if easy)
- Microservices, Redis, Kafka, event sourcing, load testing at 10k RPS

---

## 6. Booking states (keep it simple)

```
PENDING  → user created order, waiting for payment
PAID     → SSLCommerz confirmed and validated
CANCELLED→ user cancelled
FAILED   → payment failed / expired
```

Only `PAID` bookings count as real tickets.

---

## 7. Payment rules (important — do not skip)

SSLCommerz uses three steps:

1. **Create session** (server-side): POST to `/gwprocess/v4/api.php` with store credentials, `tran_id`, amount, `success_url`, `fail_url`, `cancel_url`, `ipn_url`. Response gives `GatewayPageURL` — redirect the browser there.
2. **IPN + return URL**: SSLCommerz POSTs payment data to `ipn_url` and redirects the browser to `success_url`.
3. **Validate**: call the Order Validation API with `val_id` — never trust the browser or IPN alone.

Mandatory checks before marking a booking PAID:

- `status === "VALID"` (or validation API returns `VALID` / `VALIDATED`)
- `tran_id` exists in our database
- `amount` from SSLCommerz **equals** the amount in our database
- `currency === "BDT"`
- Store `val_id` as unique — if we already processed it, do nothing (idempotency)

Sandbox test card: `4111111111111111`, expiry `12/26`, CVV `111`, OTP `111111`.
Sandbox credentials (public test store): store_id `testbox`, store_passwd `qwerty` — or use your own sandbox account.

Endpoints:
- Sandbox session: `https://sandbox.sslcommerz.com/gwprocess/v4/api.php`
- Sandbox validate: `https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php`
- Live base: `https://securepay.sslcommerz.com`

---

## 8. Definition of done for v1

- [ ] A new user can register, log out, and log back in.
- [ ] Search returns trains for a real date.
- [ ] Selecting an available seat creates a PENDING booking with a unique `tran_id`.
- [ ] Paying in SSLCommerz sandbox redirects back and the booking becomes PAID.
- [ ] Two people cannot book the same seat on the same train/date (database unique constraint).
- [ ] The ticket page shows the correct PNR and QR.
- [ ] "My bookings" shows only the logged-in user's bookings.
- [ ] A replayed IPN/validation response does not create a second payment.

---

## 9. Answers to common "what if"

| Question | Answer |
|---|---|
| "Which database is better?" | PostgreSQL is better for production; SQLite is better *right now* because there is nothing to install. Prisma makes switching easy. |
| "Do I need Redis?" | No. Not for this version. |
| "Do I need a separate backend?" | No. Next.js route handlers are the backend. |
| "Can I use real money now?" | No. Sandbox only until the flow is tested. |
