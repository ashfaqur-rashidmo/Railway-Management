# Step-by-Step Build Guide — Next.js + SQLite + SSLCommerz

Follow the steps in order. Do not jump ahead. Each step ends with a check you can run.

Use `docs/requirements-simple.md` as the requirement source.

---

## Step 1 — Prepare accounts and credentials (15 min)

1. Create a sandbox merchant account at https://developer.sslcommerz.com/registration/ (or use the public test store: `testbox` / `qwerty`).
2. Note your **Store ID** and **Store Password**.
3. In the SSLCommerz merchant panel, set your **IPN URL** to your public callback URL. Locally this needs a tunnel (Step 11).
4. Install Node.js 20+ and Git.

**Check:** you can log into the sandbox merchant panel and see the store ID.

---

## Step 2 — Create the Next.js app (10 min)

```bash
npx create-next-app@latest railway-express --typescript --tailwind --eslint --app --src-dir --use-npm
cd railway-express
npm run dev
```

Choose defaults when prompted. Open http://localhost:3000.

**Check:** the Next.js welcome page appears.

---

## Step 3 — Install dependencies and create `.env` (10 min)

```bash
npm install prisma@6 @prisma/client@6 bcryptjs jose zod qrcode
npm install -D @types/bcryptjs @types/qrcode tsx
npx prisma init --datasource-provider sqlite
```

Create `.env`:

```env
DATABASE_URL="file:./dev.db"
APP_URL="http://localhost:3000"
SESSION_SECRET="change-this-to-a-long-random-string"

SSL_MODE="sandbox"
SSL_STORE_ID="testbox"
SSL_STORE_PASS="qwerty"
```

Add `.env` to `.gitignore` (create-next-app already does this).

**Check:** `.env` exists and `npx prisma validate` succeeds after Step 4.

---

## Step 4 — Define the database schema (20 min)

Replace `prisma/schema.prisma` with:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

model User {
  id       Int       @id @default(autoincrement())
  email    String    @unique
  name     String
  password String
  role     String    @default("PASSENGER")
  bookings Booking[]
}

model Train {
  id      Int       @id @default(autoincrement())
  name    String
  from    String
  to      String
  depart  String
  arrive  String
  price   Int
  seats   Seat[]
  bookings Booking[]
}

model Seat {
  id     Int    @id @default(autoincrement())
  number String
  trainId Int
  train  Train  @relation(fields: [trainId], references: [id])
  @@unique([trainId, number])
}

model Booking {
  id            String   @id @default(cuid())
  tranId        String   @unique
  userId        Int
  trainId       Int
  seatId        Int
  date          String
  passengerName String
  amount        Int
  status        String   @default("PENDING")
  valId         String?  @unique
  createdAt     DateTime @default(now())
  user          User     @relation(fields: [userId], references: [id])
  train         Train    @relation(fields: [trainId], references: [id])
  @@unique([trainId, seatId, date])
}
```

The last line is your **no-double-booking guard**: one booking per seat per train per date. (In production you'd use a PostgreSQL partial unique index so cancelled seats can be rebooked; for v1 we delete cancelled rows.)

Now run:

```bash
npx prisma migrate dev --name init
npx prisma generate
```

Create `prisma/seed.ts` with 2–3 trains and 10 seats each, then add to `package.json`:

```json
"prisma": { "seed": "tsx prisma/seed.ts" }
```

Run `npx prisma db seed`.

**Check:** open the data with `npx prisma studio` — you should see trains and seats.

---

## Step 5 — Add simple email + password auth (45 min)

Create `src/lib/db.ts`:

```ts
import { PrismaClient } from "@prisma/client";
export const db = new PrismaClient();
```

Create `src/lib/auth.ts` using `jose` + a signed httpOnly cookie:

- `hashPassword(pw)` → `bcryptjs.hash(pw, 10)`
- `verifyPassword(pw, hash)` → `bcryptjs.compare`
- `createSession(userId)` → `new SignJWT({ sub: String(userId) }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("7d").sign(secret)` then set cookie `session` (httpOnly, sameSite lax, secure in prod)
- `getSession()` → read cookie with `cookies()` from `next/headers`, verify, return userId or null
- `requireUser()` → redirect to `/login` if no session

Route handlers:
- `POST /api/auth/register` — validate email/password with Zod, check unique, hash, create user, set session
- `POST /api/auth/login` — verify, set session
- `POST /api/auth/logout` — delete cookie

Pages:
- `/register` and `/login` — simple forms calling the above APIs

**Check:** register, log out, log back in, and refresh the page without losing the session.

---

## Step 6 — Add the search page (45 min)

- `/` — a form with From, To, Date.
- `GET /api/trains?from=&to=&date=` — query `db.train.findMany({ where: { from, to } })`.
- `/trains` — server component that reads search params and renders results with price and a "Select seat" link.

Keep the UI plain; styling is not the priority.

**Check:** searching for a seeded route returns the seeded trains.

---

## Step 7 — Seat selection + create booking (45 min)

- `/train/[id]/seats?date=YYYY-MM-DD` — list seats for that train. For each seat, check if a booking with `(trainId, seatId, date)` and status `PENDING` or `PAID` exists. If yes, show it as taken.
- `POST /api/bookings` — require login; body `{ trainId, seatId, date, passengerName }`. Validate with Zod. Re-check seat availability **inside the same request**, then create booking with:
  - `status: "PENDING"`
  - `tranId` = unique string (e.g. `JS` + `Date.now()` + random 6 digits) — must be ≤30 chars
  - `amount` = the train price (never take the amount from the client)
- On unique-constraint failure (P2002), return "seat just taken".

**Check:** two browser windows cannot book the same seat — the second gets an error.

---

## Step 8 — Start SSLCommerz payment (45 min)

Create `src/lib/sslcommerz.ts`:

```ts
const BASE = process.env.SSL_MODE === "live"
  ? "https://securepay.sslcommerz.com"
  : "https://sandbox.sslcommerz.com";

const credentials = () => ({
  store_id: process.env.SSL_STORE_ID!,
  store_passwd: process.env.SSL_STORE_PASS!,
});

export async function createSession(p: Record<string, string>) {
  const body = new URLSearchParams({
    ...credentials(),
    currency: "BDT",
    product_category: "railway ticket",
    product_profile: "travel-vertical",
    shipping_method: "NO",
    ...p,
  });
  const res = await fetch(`${BASE}/gwprocess/v4/api.php`, {
    method: "POST",
    body,
    cache: "no-store",
  });
  return res.json();
}

export async function validatePayment(valId: string) {
  const q = new URLSearchParams({ ...credentials(), val_id: valId, format: "json" });
  const res = await fetch(`${BASE}/validator/api/validationserverAPI.php?${q}`, {
    cache: "no-store",
  });
  return res.json();
}
```

Create `POST /api/pay/[bookingId]`:

- Load booking (must belong to the logged-in user, status PENDING).
- Build URLs:
  - `success_url`: `${APP_URL}/payment/success?tran_id=${booking.tranId}`
  - `fail_url`: `${APP_URL}/payment/fail`
  - `cancel_url`: `${APP_URL}/payment/cancel`
  - `ipn_url`: `${APP_URL}/api/payment/ipn`
- Also send mandatory customer fields: `cus_name`, `cus_email`, `cus_add1`, `cus_city`, `cus_postcode`, `cus_country=Bangladesh`, `cus_phone`, `product_name`, `product_amount`.
- Pass `value_a = booking.id` so you can find it in callbacks.
- Call `createSession`. If `status === "SUCCESS"`, return `{ url: GatewayPageURL }` to the browser; the client does `window.location.href = url`.

**Check:** clicking "Pay" redirects to the SSLCommerz sandbox page.

---

## Step 9 — Handle IPN, validation, and success (60 min) — most important step

Create `POST /api/payment/ipn/route.ts`:

1. Read the POST body: `tran_id`, `val_id`, `status`, `amount`, `currency`.
2. If `status !== "VALID"` → record FAILED and return 200.
3. Call `validatePayment(val_id)`.
4. Accept only `status` `VALID` or `VALIDATED` from the validation API.
5. Load the booking by `tran_id`. Check `amount` equals `booking.amount` and `currency === "BDT"`.
6. If `booking.valId` is already set → return 200 (already processed, idempotent).
7. Update booking: `status = "PAID"`, `valId = val_id`.

Create `/payment/success` page (server component):

- Read `tran_id` from query. Find the booking.
- **Do not trust the page visit.** If status is still PENDING, call the same validation helper with the `val_id` (you can store `val_id` on the booking from IPN, or call validation using the `val_id` returned to the success URL if present). Simplest v1 approach: rely on IPN to mark PAID and show "processing — refresh in a few seconds" if still PENDING.
- Show the ticket when PAID.

Add `/payment/fail` and `/payment/cancel` — show a message and a link back to the booking.

**Security rules (non-negotiable):**
- Never mark PAID from the browser's success page alone.
- Always compare amounts.
- Always save `val_id` as unique.
- IPN has no login session — it is server-to-server only.

**Check:** run a sandbox payment, confirm the booking becomes PAID, then replay the same IPN body manually with `curl` — nothing changes.

---

## Step 10 — Ticket page + My bookings (30 min)

- `/bookings` — require login, list `db.booking.findMany({ where: { userId } })`.
- `/ticket/[id]` — require login **and ownership**; show PNR (= booking.id), train, date, seat, passenger, amount, status.
- Generate a QR from the PNR with the `qrcode` library. For v1, render the QR as a data URL in an `<img>`; skip PDF.

**Check:** user A cannot open user B's ticket URL — return 404/403.

---

## Step 11 — Test locally with a public URL (20 min)

SSLCommerz needs publicly reachable callback URLs.

```bash
npx localtunnel --port 3000
```

Copy the https URL it prints, set `APP_URL` in `.env` to that URL, restart the app, and update the IPN URL in the SSLCommerz sandbox panel.

Test card: **4111111111111111**, expiry **12/26**, CVV **111**, OTP **111111**.

**Check:** a full sandbox payment completes and the booking status changes to PAID.

---

## Step 12 — Cancel + refund (only after F1–F6 work, 45 min)

- `POST /api/bookings/[id]/cancel` — only the owner, only PAID bookings.
- Delete the booking row (frees the seat under the current unique constraint) and call the SSLCommerz refund API:
  - Sandbox: `https://sandbox.sslcommerz.com/validator/api/merchantTransIDvalidationAPI.php`
  - Live: `https://securepay.sslcommerz.com/validator/api/merchantTransIDvalidationAPI.php`
- Store a `Refund` record with the refund request ID. Do not claim the refund is complete until SSLCommerz confirms.
- For v1, show "refund requested" rather than "refunded".

**Check:** cancelling frees the seat so another user can book it.

---

## Step 13 — Deployment checklist (when ready)

- [ ] Switch Prisma provider to `postgresql` and set `DATABASE_URL` (required on Vercel/serverless).
- [ ] Set all env vars in the host; never commit `.env`.
- [ ] Set `SSL_MODE=live` and replace store credentials only after sandbox testing.
- [ ] Update `success_url`, `fail_url`, `cancel_url`, `ipn_url` to your live domain.
- [ ] Set the IPN URL in the SSLCommerz live merchant panel.
- [ ] Turn on HTTPS everywhere; cookies must be `secure` in production.
- [ ] Add a simple health check page and error logging.

---

## Order of work (short version)

1. Credentials → 2. App → 3. Env/deps → 4. DB schema + seed → 5. Auth → 6. Search → 7. Seats + booking → 8. Pay request → 9. IPN + validation → 10. Ticket + bookings → 11. Tunnel test → 12. Cancel → 13. Deploy.

**Rule:** do not start step 8 until step 7 works. Do not start step 10 until step 9 is verified with a real sandbox payment.
