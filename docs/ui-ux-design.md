# UI/UX design

| Field | Value |
|---|---|
| Project | Railway Express Tickets |
| Document | UI/UX Design |
| Version | 1.0 |
| Date | 2026-12-03 |
| Status | Active — aligns with `requirements-simple.md` |
| Note | Screens and components are described, not implemented by this review |

---

## 1. UI foundations

| Area | Choice |
|---|---|
| Framework | Next.js App Router (server components by default; client components only where interaction is needed) |
| Styling | Tailwind CSS |
| Components | shadcn/ui in `components/ui`; shared components in `components/shared`; layouts in `components/layouts` |
| Forms | React Hook Form + Zod (client validation mirrored by server validation) |
| Icons | Lucide React |
| Layout | Responsive, mobile-first, keyboard usable |

The browser talks only to Next.js Route Handlers. It never imports Mongoose, database credentials, or payment secrets.

---

## 2. Route groups and screens

```text
src/app/
├── (public)/            Landing / informational pages only
├── (auth)/              Login, register
├── (passenger)/         Search, results, booking, payment result, ticket, dashboard
├── (operator)/          Operator dashboard, assigned trains, journeys, bookings
├── (admin)/             Admin dashboard, users/roles, operators, trains, stations, journeys, bookings, payments, activity
└── api/                 Route Handlers (no UI)
```

Unauthenticated visitors see only `(public)` and `(auth)` pages (assumption A-02). There is no Guest role.

### 2.1 Passenger screens

| Screen | Purpose | Key content |
|---|---|---|
| Search | Find journeys | Origin, destination, date form (React Hook Form + Zod) |
| Results | Pick a journey | Train, times, fare, unallocated seat count/available seats |
| Booking | Choose one or more seats | Seat grid/list, selected seats summary, fare from server |
| Payment result | Show outcome after returning from provider | Status message only; **never** confirms the booking |
| Booking history | List passenger's bookings | Status badges (`AWAITING_PAYMENT`, `CONFIRMED`, etc.) |
| Ticket | Digital ticket | Booking reference, journey, seats, passenger, QR code; only for `CONFIRMED` |
| Dashboard | Passenger home | Quick search, recent bookings, tickets |

### 2.2 Operator screens

| Screen | Purpose |
|---|---|
| Dashboard | Assigned trains, journey summary, bookings for assigned trains |
| Assigned trains | View/edit only assigned trains |
| Journeys | Create/edit schedules for assigned trains, set capacity (≤ 100) |
| Bookings | View bookings for assigned trains |

### 2.3 Admin screens

| Screen | Purpose |
|---|---|
| Dashboard | Platform overview and activity |
| Users & roles | Manage users and assign Passenger/Operator/Admin roles |
| Operators | Manage operators and their train assignments |
| Trains & stations | Global reference data management |
| Journeys | Global schedule management |
| Bookings & payments | View all bookings and payment records |
| Activity | Monitor platform activity and flagged manual-refund cases |

---

## 3. Forms and validation

- Every form uses React Hook Form with a Zod schema.
- Zod schemas are shared with the server where practical; the Route Handler revalidates every request.
- Errors appear inline next to the field plus a short summary.
- Amounts are never editable by the passenger; the fare comes from the journey.
- No forms for excluded features: cancellation, refund, waitlist, class selection, intermediate stop selection, or purchase limits.

---

## 4. Status messages and error states

| Situation | User-facing message style |
|---|---|
| Search has no results | "No journeys found for this route and date. Try another date." |
| Seat unavailable at confirmation | "A selected seat is no longer available. No seats were assigned. Please try again." |
| Payment failed | "Payment was not completed. No ticket was issued." |
| Payment received, allocation failed | "Payment received, but seats could not be assigned. No ticket was issued. Our team will handle this manually." |
| Unauthorized | Neutral "You don't have access to this page" (no data leakage) |
| Ticket requested before confirmation | Ticket page is unavailable (404/neutral message) |

Do not show "Refund processing" or "Cancelled" language — refunds and cancellation are out of scope.

---

## 5. Availability display rule

Availability shown before booking is informational. Do not present it as a reservation or promise. The UI should avoid wording like "held for you" or "reserved for 10 minutes" because the MVP has **no seat holds**.

---

## 6. Accessibility and responsiveness

- All forms and controls reachable by keyboard.
- Visible focus states and labels for every input.
- Status conveyed by text, not colour alone.
- Layout works on phone and desktop widths.
- Loading, empty, error, and success states are defined for search, booking, payment result, and ticket screens.

---

## 7. Component map

| Component type | Source | Examples |
|---|---|---|
| Primitives | shadcn/ui (`components/ui`) | Button, Input, Card, Dialog, Table, Badge, Select, Form |
| Shared | `components/shared` | SeatPicker, JourneyCard, BookingStatusBadge, TicketView, SearchForm |
| Layouts | `components/layouts` | PublicLayout, AuthLayout, PassengerLayout, OperatorLayout, AdminLayout |
| Hooks | `hooks` | Form helpers, session/role helpers (client-side convenience only) |

Client-side role helpers hide UI but are **not** authorization; server-side checks are mandatory (`security.md`).
