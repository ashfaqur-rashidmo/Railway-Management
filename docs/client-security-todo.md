# Client-side security TODO — RailBondhu web app

Reviewed 2026-12-12. Companion to [`security-todo.md`](./security-todo.md)
(server/API findings S1–S14). Work **in order**: check the box, add the date
+ one-line note when verified, then tell the assistant “do C3” to implement
just that item.

**Progress: 0 / 10 done**

| # | Issue | Priority | Status |
|---|-------|----------|--------|
| C1 | Any signed-in user can promote anyone (incl. themselves) to admin | P0 | ⏳ pending |
| C2 | Dashboard pages unguarded (admin/operator data + actions public) | P0 | ⏳ pending (intentional for now) |
| C3 | Sensitive data retained in `sessionStorage` (NID, contact, bookingId) | P1 | ⏳ pending |
| C4 | Capability URLs: ticket/payment links leak PII to anyone with the link | P1 | ⏳ pending |
| C5 | Payment init not bound to the booking owner (client sends bookingId only) | P1 | ⏳ pending (= server S6) |
| C6 | Chat message sent in URL query string (GET) | P2 | ⏳ pending |
| C7 | Auth-form polish: duplicate label/`htmlFor`, weak password guidance | P2 | ⏳ pending |
| C8 | Subscribe form fakes success (no backend, no real validation beyond `type=email`) | P3 | ⏳ pending |
| C9 | No print stylesheet — Download PDF prints nav/footer too | P3 | ⏳ pending |
| C10 | Clickjacking/headers depend on server fix (helmet, server S11) | P2 | ⏳ pending (tracked server-side) |

---

## P0 — before public deployment

- [ ] **C1. Privilege escalation in Users & roles**
  - Files: `client/app/api/admin/users/[id]/route.ts:17` (PATCH allows *any* signed-in user to change any role), `client/components/dashboard/UsersRoleTable.tsx`
  - Do: require admin role in the PATCH (and GET list) route handlers server-side; as defence-in-depth, hide/disable role selects for non-admin viewers in the table.
  - Done when: a passenger session PATCHing their own/existing user to `admin` gets 403; admin still works.

- [ ] **C2. Dashboard routes are unguarded (temporary, by request)**
  - Files: `client/app/dashboard/layout.tsx`, `client/app/dashboard/page.tsx`, all `app/dashboard/**/page.tsx` (guards removed 2026-12-11 for ease of work)
  - Do: restore `requireSession` in the layout and `requireRole("admin" | "operator" | "passenger")` per section before launch; keep sidebar role-from-URL as UX only.
  - Done when: logged-out `/dashboard/admin/*` redirects to `/signin`; wrong-role users redirect to their own dashboard.
  - Note: tracked on the server side as S1 — do both together.

## P1 — high

- [ ] **C3. Stop retaining sensitive data in `sessionStorage`**
  - Files: `client/app/(public)/searchTrain/[trainId]/passengers/PassengersClient.tsx:278` (saves full `passengerSelection` incl. passengers’ **NID**, contact email/mobile, `bookingId`), `client/lib/passengers.ts`
  - Why: `sessionStorage` is readable by any JS on the origin — one XSS anywhere exposes NIDs for the whole tab session. The server already has the data after save; the client only needs `bookingId` (+ seats/class for display fallbacks).
  - Do: store a trimmed selection (drop `nid`; keep contact only if a later step truly needs it), and clear the key after the ticket step.
  - Done when: after booking save, `sessionStorage.passengerSelection` contains no NID/contact PII; flow still works end-to-end.
  - Verified positive: no `localStorage` anywhere in the app; no `dangerouslySetInnerHTML`/eval (grep-clean) — React escaping covers rendered names/answers.

- [ ] **C4. Ticket/payment links are capability URLs**
  - Files: ticket page Share button (`TicketClient.tsx`, copies URL incl. `bookingId`), payment/failure/ticket links built from `bookingId` (`lib/trip-details.ts` href builders)
  - Why: anyone holding the link can view the ticket (passenger names, email, mobile, PNR) and — while unpaid — open the payment page. Sharing = sharing personal data.
  - Do: keep the links (they’re the product flow) but gate the *data* server-side (see server S5/S6 ownership checks); in Share, warn that the link contains booking details.
  - Done when: a logged-out/different user opening a ticket link cannot see another traveller’s details.

- [ ] **C5. Payment init ownership (client half of server S6)**
  - Files: `client/app/(public)/searchTrain/[trainId]/payment/PaymentClient.tsx` (`api.payment.init(bookingId, method)`)
  - Do: nothing client-side beyond surfacing the server’s 403 message (already shown via the error banner) — tracked here so the end-to-end check isn’t missed when server S6 lands.
  - Done when: signed-in user B initializing user A’s booking sees a clear error; owner succeeds.

## P2 — medium

- [ ] **C6. Chat message in the URL**
  - Files: `client/lib/api.ts` (`api.chat.send` → `GET /chat/general?message=…`), `server/src/chat/chat.routes.ts`
  - Do: switch to `POST /chat/general { message }` on both sides (when the server route is next touched); until then accept that messages land in logs/proxies.
  - Verified positive: AI replies render as React text (escaped, `**` stripped) — no HTML injection from model output.

- [ ] **C7. Auth form fixes**
  - Files: `client/components/auth/SignUpForm.tsx:118` (confirm-password label has `htmlFor="password"` duplicating the password field; `name="confirm password"` contains a space/id with space)
  - Do: unique `id`/`htmlFor`/`name` for confirm field; keep the rest (autocomplete attributes are already correct, `callbackURL` is fixed to `/` so no open-redirect, role is `input:false` server-side so signup can’t self-promote ✅).
  - Also consider a password-strength hint (client already enforces ≥8; server/Better Auth is the real gate).

- [ ] **C10. Browser-delivered security headers**
  - The client cannot set `X-Frame-Options`/CSP itself — tracked as server S11 (helmet). Until then the app is frameable (clickjacking) and has no CSP. Re-check after S11 lands.

## P3 — low / polish

- [ ] **C8. Subscribe form is cosmetic**
  - Files: `client/components/subscribe-form.tsx` — sets a success state without any backend call, so users are “subscribed” to nothing. Wire to a real endpoint/list or remove the success claim; add the same email validation the auth forms use.
- [ ] **C9. Print stylesheet for the ticket**
  - Files: `client/app/(public)/searchTrain/[trainId]/ticket/TicketClient.tsx` (Download PDF = `window.print()`)
  - Do: add print CSS (`@media print` in `globals.css`) hiding navbar/footer/buttons so the printed page is just the e-ticket card.

---

## Verified good (no action)

- No `dangerouslySetInnerHTML`, `eval`, or `innerHTML` anywhere; all user/DB/AI text renders through React escaping
- No secrets in the client bundle: only `NEXT_PUBLIC_API_BASE` / `NEXT_PUBLIC_BETTER_AUTH_URL` are exposed (both non-secret); `lib/auth.ts`/`lib/db.ts` are server-only and not imported by client components
- Auth forms: correct `autoComplete`, fixed post-login redirect (`/`), server-enforced password rules; signup cannot set role (`input:false`)
- Client validation (passenger names/age/NID format, BD mobile, email) mirrors server validation — and the server re-validates everything, so bypassing the UI gains nothing
- Payment money values are never trusted from the client (server recomputes from fare × seats)
- `window.location` redirect after payment init goes only to the server-returned gateway URL
