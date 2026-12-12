# Security TODO — RailBondhu API hardening

Ranked from the server-side security audit. Work through them **in order**:
check the box, add the date + a one-line note when verified. Tell the
assistant “do S4” (etc.) and it will implement just that item.

**Progress: 3 / 11 done** — last updated 2026-12-11

| # | Item | Priority | Status |
|---|------|----------|--------|
| S1 | Auth middleware everywhere + default-deny admin checks | P0 | ⏳ pending (payments only, see S2/S3) |
| S2 | Payment records admin-only | P0 | ✅ done 2026-12-11 |
| S3 | Payment init requires a signed-in session | P0 | ✅ done 2026-12-11 |
| S4 | CORS allowlist (no wildcard) | P1 | ✅ done 2026-12-11 |
| S5 | Ownership scoping on booking/user reads (PII: NID, paymentTranId, emails) | P0 | ⏳ pending |
| S6 | Payment-init ownership binding (only the booking’s owner/staff) | P0 | ⏳ pending |
| S7 | Rate limiting (chat, payment init, global baseline) | P1 | ⏳ pending |
| S8 | Seat-inventory enforcement + correct seat counting | P1 | ⏳ pending |
| S9 | Remove client-fare fallback for class-less trains | P2 | ⏳ pending |
| S10 | Split DB credentials (least privilege) + rotate secrets | P1 | ⏳ pending |
| S11 | Error/info leakage cleanup (gateway payload, raw errors, headers, logs) | P2 | ⏳ pending |
| S12 | Callback hardening (POST-only failure records, fix fallback redirects) | P2 | ⏳ pending |
| S13 | Chat transport: POST body, timeouts, end/remove `/chat/stream` | P2 | ⏳ pending |
| S14 | Hygiene: dead `routes/index.ts`, duplicate urlencoded, listen-after-connect | P3 | ⏳ pending |

---

## P0 — before any public deployment

- [ ] **S1. Extend auth middleware to all routes, default-deny admin checks**
  - Files: `server/src/middleware/auth.ts`, `server/src/app.ts`, `server/src/Trains/trains.ts:44`, `server/src/Stations/stations.ts:35`
  - Do: `requireAuth` on every mutating route (POST/PATCH/DELETE in trains, stations, bookings); `requireAdmin` on admin-only mutations; remove `!user ||` from `isAdmin()` so unauthenticated = denied. Keep public GETs (search, availability, stations/trains list, chat FAQ).
  - Done when: unauthenticated `DELETE /trains/:id`, `PATCH /bookings/:id`, `POST /stations` all return 401; logged-in passenger gets 403 on mutations; admin passes.
  - Note: payments routes already enforce this (S2/S3) — this item covers everything else.

- [x] **S2. Payment records: admin only** — ✅ 2026-12-11
  - `GET /payment`, `/payments`, `/payment/list` guarded by `requireAdmin` (`server/src/payment/payments.ts`).
  - Verified: anonymous 401, passenger 403, admin 200.

- [x] **S3. Payment init: signed-in users only** — ✅ 2026-12-11
  - `POST /payment/init` guarded by `requireAuth` (any role). Anonymous/bad cookie → 401.

- [ ] **S5. Ownership scoping on reads (PII)**
  - Files: `server/src/modules/bookings/bookings.route.ts` (list GET, `/:id` GET), `server/src/modules/users/users.route.ts`
  - Do: for non-admins, force booking filters to the **session** email/userId (ignore client-sent `email`/`userId`); project out `passengers[].nid` and `paymentTranId` for non-owners; make `GET /users` + `/users/:id` admin-only.
  - Done when: passenger A cannot fetch passenger B’s booking by id/email; `/users` returns 403 for passengers, 200 for admins; admin still sees everything.
  - Partial ✅: chat data answers already scope by session email (2026-12-11).

- [ ] **S6. Bind payment init to the booking owner**
  - Files: `server/src/payment/payments.ts` (`/init`)
  - Do: after loading the booking in init, allow only if `booking.contact.email === session.email` or role is ADMIN/OPERATOR; otherwise 403. (Prevents hijacking someone else’s `bookingId` and overwriting `paymentTranId`.)
  - Done when: signed-in user B gets 403 initializing user A’s booking; owner and admin succeed.

## P1 — high

- [x] **S4. CORS allowlist** — ✅ 2026-12-11
  - Origin restricted to `NEXT_PUBLIC_CLIENT_URL` with credentials; evil-origin preflight no longer gets `*`.

- [ ] **S7. Rate limiting**
  - Files: `server/src/app.ts` (global), `server/src/chat/chat.routes.ts`, `server/src/payment/payments.ts` (init)
  - Do: add `express-rate-limit`; strict limits on `/chat/general` (Gemini cost) and `/payment/init` (session spam); sane global baseline. Requires `trust proxy` decision when behind a proxy/live host.
  - Done when: rapid repeated chat/init calls return 429; normal use unaffected.

- [ ] **S8. Seat-inventory enforcement + correct counting**
  - Files: `server/src/modules/bookings/bookings.route.ts` (POST), `server/src/modules/search/search.route.ts:198`, `server/src/modules/availability/availability.route.ts:83`
  - Do: on booking create, sum seats of active bookings for train+date+coach+class and reject conflicts/oversell (unique partial index on active bookings’ seats is the belt-and-braces version); count with `$sum: { $size: '$seats' }` aggregation instead of 1-per-booking (search + availability). Decide UNPAID-hold expiry semantics first.
  - Done when: double-booking the same seat is rejected; availability drops by the real seat count.

- [ ] **S10. Split database credentials + rotate**
  - Files: `server/.env`, `client/.env` (Atlas users)
  - Do: separate least-privilege Atlas users — API user: read/write app collections only (bookings/payments/trains/stations, *not* auth `user/session/account`); auth user: auth collections only. Rotate the current shared password (it has lived in two `.env` files).
  - Done when: API user cannot read `account`/`session`; both apps still run.

## P2 — medium

- [ ] **S9. Remove client-fare fallback**
  - Files: `server/src/modules/bookings/bookings.route.ts:239`
  - Do: require `classes` on the train (reject booking creation for class-less trains) instead of trusting client `farePerSeat`; needed if S8’s booking flow should ever create trains via admin UI — seed/admin trains must carry fares.
  - Done when: booking against a class-less train returns 400; seeded trains unaffected.

- [ ] **S11. Error & info leakage cleanup**
  - Files: `server/src/payment/payments.ts` (init returns full gateway `api` incl. `sessionkey` at `:429`; raw `err.message` echoes), `server/src/chat/chat.routes.ts:96`, `server/src/app.ts` (no helmet, `X-Powered-By` on)
  - Do: drop `api` from init response (return only `url`/`bookingId`); generic error messages to clients (keep detail in server logs, mindful of PII); `app.disable('x-powered-by')`; add `helmet`; remove `console.log`s of chat output/gateway URLs (`payments.ts:424`, `chat.routes.ts:86`).
  - Done when: responses contain no session keys/upstream messages; security headers present.

- [ ] **S12. Callback hardening**
  - Files: `server/src/payment/payments.ts:453` (`handleGatewayResult`), `:459`, `:480`
  - Do: record FAILED/CANCELLED payments only from POST callbacks (GET is for browser redirects — anyone with a `tran_id` can otherwise forge ledger rows); fix fallback redirects to use `clientBaseUrl` (two spots still use `NEXT_PUBLIC_SERVER_URL`, landing users on `:5000/searchTrain`).
  - Done when: forged GET `/payment/fail?tran_id=…` writes nothing; unknown-tran callbacks redirect to the client app.

- [ ] **S13. Chat transport**
  - Files: `server/src/chat/chat.routes.ts`, `client/components/chat/ChatPanel.tsx` + `api.chat.send`
  - Do: move message from query string to POST body (URLs end up in logs); add request timeouts (AbortSignal) to Gemini calls; end the `/stream` response properly or remove that route; stop logging chat output.
  - Done when: chat works over POST with no message in access logs; a hung Gemini call times out cleanly.

## P3 — hygiene (optional, bundle with other work)

- [ ] **S14. Small cleanups**
  - Delete dead `server/src/routes/index.ts` (superseded by `app.ts` mounts).
  - Remove duplicate `express.urlencoded` (`app.ts:14,18`).
  - Listen only after DB connects + graceful shutdown (`server/src/server.ts:5`).
  - Consider pagination caps already in place ✅ (bookings limit ≤100 — keep as-is).

---

## Progress log

- 2026-12-11 — Audit completed; S2, S3, S4 implemented & verified (payment auth/CORS).
- 2026-12-11 — Chat made role-aware (passenger own bookings / staff latest payments) using session email — partial progress on S5.
