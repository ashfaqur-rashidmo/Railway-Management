import express, { type Request, type Response } from 'express';
import { ObjectId } from 'mongodb';
import { db } from '../../db.ts';
import {
  requireAuth,
  requireStaff,
  type SessionUser,
} from '../../middleware/auth.ts';

const router = express.Router();

export const BOOKING_STATUSES = ['UNPAID', 'CONFIRMED', 'CANCELLED'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

const MAX_PASSENGERS = 4;
const GENDERS = ['Female', 'Male', 'Other'] as const;

type BookingPassenger = {
  seat: string;
  fullName: string;
  age: number;
  gender: (typeof GENDERS)[number];
  nid: string;
};

type Booking = {
  _id?: ObjectId;
  trainId: ObjectId;
  trainCode: string;
  trainName: string;
  date: string;
  origin: string | null;
  destination: string | null;
  departureTime: string | null;
  arrivalTime: string | null;
  classCode: string;
  className: string;
  farePerSeat: number;
  coachCode: string;
  seats: string[];
  passengers: BookingPassenger[];
  contact: { mobile: string; email: string };
  userId: ObjectId | null;
  totalAmount: number;
  status: BookingStatus;
  /** Set by the payment step once the gateway session starts. */
  paymentTranId?: string;
  /** Method the traveller picked on the payment page (bkash/nagad/card/netbanking). */
  paymentMethod?: string;
  /** Set once payment succeeds (shown on the ticket). */
  pnr?: string;
  paidAt?: Date;
  paidWith?: string;
  createdAt: Date;
  updatedAt: Date;
};

type RawTrainClass = { code?: string; name?: string; fare?: number };
type RawTrain = {
  _id?: ObjectId;
  code?: string;
  name?: string;
  active?: boolean;
  classes?: RawTrainClass[];
};

const bookings = db.collection<Booking>('bookings');

bookings
  .createIndex({ trainId: 1, date: 1 })
  .catch((err) => console.error('Could not create the bookings index:', err));
bookings
  .createIndex({ status: 1 })
  .catch((err) => console.error('Could not create the bookings status index:', err));

// Every error uses the same shape: { error: { code, message } }
function fail(res: Response, status: number, code: string, message: string) {
  return res.status(status).json({ error: { code, message } });
}

function toId(value: string): ObjectId | null {
  return ObjectId.isValid(value) ? new ObjectId(value) : null;
}

/** Signed-in user populated by optionalAuth/requireAuth (role is uppercase). */
function sessionUser(res: Response): SessionUser | undefined {
  return res.locals.user as SessionUser | undefined;
}

function isStaff(user: SessionUser | undefined): boolean {
  return user?.role === 'OPERATOR' || user?.role === 'ADMIN';
}

/** A booking belongs to the signed-in user who created it (userId) or whose account email is the contact email (legacy bookings). */
function ownsBooking(user: SessionUser | undefined, booking: Booking): boolean {
  if (!user) return false;
  if (booking.userId && String(booking.userId) === user.id) return true;
  return Boolean(
    user.email && booking.contact?.email?.toLowerCase() === user.email.toLowerCase(),
  );
}

function cleanString(value: unknown, maxLength: number): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : '';
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

/** "01712-345 678" / "+8801712345678" -> "1712345678" (null when invalid). */
function normalizeBdMobile(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  let digits = value.replace(/\D/g, '');
  if (digits.startsWith('880')) digits = digits.slice(3);
  if (digits.startsWith('0')) digits = digits.slice(1);
  return /^1[3-9]\d{8}$/.test(digits) ? digits : null;
}

/** "cha-023" -> canonical "CHA-23" for the given coach, else null. */
function normalizeSeat(value: unknown, coachCode: string): string | null {
  if (typeof value !== 'string') return null;
  const match = /^([A-Za-z]{2,10})-(\d{1,3})$/.exec(value.trim());
  if (!match) return null;
  if (match[1].toUpperCase() !== coachCode) return null;
  return `${coachCode}-${Number(match[2])}`;
}

function normalizeGender(value: unknown): (typeof GENDERS)[number] | null {
  if (typeof value !== 'string') return null;
  const found = GENDERS.find(
    (gender) => gender.toLowerCase() === value.trim().toLowerCase(),
  );
  return found ?? null;
}

function parsePassenger(
  value: unknown,
  index: number,
  seats: string[],
): BookingPassenger | string {
  if (!value || typeof value !== 'object') {
    return `passengers[${index}] must be an object.`;
  }
  const passenger = value as Record<string, unknown>;

  const fullName = cleanString(passenger.fullName, 120).replace(/\s+/g, ' ');
  const nameWords = fullName.split(' ').filter(Boolean);
  if (nameWords.length < 2 || nameWords.some((word) => word.length < 2)) {
    return `passengers[${index}].fullName must be the full name as on ID (first and last name).`;
  }

  const ageValue =
    typeof passenger.age === 'number'
      ? passenger.age
      : /^\d+$/.test(String(passenger.age ?? '').trim())
        ? Number(String(passenger.age).trim())
        : NaN;
  if (!Number.isInteger(ageValue) || ageValue < 1 || ageValue > 120) {
    return `passengers[${index}].age must be a whole number between 1 and 120.`;
  }

  const gender = normalizeGender(passenger.gender);
  if (!gender) {
    return `passengers[${index}].gender must be Female, Male or Other.`;
  }

  const nid = cleanString(passenger.nid, 17);
  if (nid && !/^\d+$/.test(nid)) {
    return `passengers[${index}].nid must contain digits only.`;
  }
  if (nid && ![10, 13, 17].includes(nid.length)) {
    return `passengers[${index}].nid must be 10, 13 or 17 digits.`;
  }

  let seat = seats[index];
  if (passenger.seat !== undefined) {
    const coachCode = seats[index].split('-')[0];
    const normalized = normalizeSeat(passenger.seat, coachCode);
    if (!normalized || !seats.includes(normalized)) {
      return `passengers[${index}].seat must be one of the booked seats.`;
    }
    seat = normalized;
  }

  return { seat, fullName, age: ageValue, gender, nid };
}

// POST /bookings -> save a booking as UNPAID. Payment comes later; the
// status only changes once payment succeeds (not part of this endpoint).
// Sign-in required; the owner is always the session user (a userId sent
// in the body is never trusted).
router.post('/', requireAuth, async (req: Request, res: Response) => {
  const body = (req.body ?? {}) as Record<string, unknown>;

  const trainId = typeof body.trainId === 'string' ? toId(body.trainId) : null;
  if (!trainId) return fail(res, 400, 'INVALID_ID', 'A valid trainId is required.');

  const date = cleanString(body.date, 10);
  if (!isValidDate(date)) {
    return fail(res, 400, 'VALIDATION_ERROR', 'date must be a valid YYYY-MM-DD date.');
  }

  const coachCode = cleanString(body.coachCode, 10).toUpperCase();
  if (!/^[A-Z]{2,10}$/.test(coachCode)) {
    return fail(res, 400, 'VALIDATION_ERROR', 'coachCode is required (letters only).');
  }

  if (!Array.isArray(body.seats) || body.seats.length === 0) {
    return fail(res, 400, 'VALIDATION_ERROR', 'seats must be a non-empty list.');
  }
  if (body.seats.length > MAX_PASSENGERS) {
    return fail(res, 400, 'VALIDATION_ERROR', `A booking can have at most ${MAX_PASSENGERS} seats.`);
  }
  const seats = body.seats.map((seat) => normalizeSeat(seat, coachCode));
  if (seats.some((seat) => seat === null)) {
    return fail(res, 400, 'VALIDATION_ERROR', `Each seat must look like ${coachCode}-23.`);
  }
  const cleanSeats = seats as string[];
  if (new Set(cleanSeats).size !== cleanSeats.length) {
    return fail(res, 400, 'VALIDATION_ERROR', 'seats must not contain duplicates.');
  }

  if (!Array.isArray(body.passengers) || body.passengers.length !== cleanSeats.length) {
    return fail(res, 400, 'VALIDATION_ERROR', 'passengers must have exactly one traveller per seat.');
  }
  const passengers: BookingPassenger[] = [];
  for (let i = 0; i < body.passengers.length; i += 1) {
    const parsed = parsePassenger(body.passengers[i], i, cleanSeats);
    if (typeof parsed === 'string') {
      return fail(res, 400, 'VALIDATION_ERROR', parsed);
    }
    passengers.push(parsed);
  }

  const contact = (body.contact ?? {}) as Record<string, unknown>;
  const mobile = normalizeBdMobile(contact.mobile);
  if (!mobile) {
    return fail(res, 400, 'VALIDATION_ERROR', 'contact.mobile must be a valid Bangladeshi mobile number.');
  }
  const email = cleanString(contact.email, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return fail(res, 400, 'VALIDATION_ERROR', 'contact.email must be a valid email address.');
  }

  let train: RawTrain | null;
  try {
    train = await db.collection<RawTrain>('trains').findOne({ _id: trainId });
  } catch (err) {
    console.error(err);
    return fail(res, 500, 'INTERNAL_ERROR', 'Could not load the train.');
  }
  if (!train || train.active === false) {
    return fail(res, 404, 'NOT_FOUND', 'Train not found.');
  }

  // Fare is taken from the train's own class when configured, so totals
  // cannot be invented by the client. Trains without classes fall back to
  // the fare sent by the client.
  const classCodeInput = cleanString(body.classCode, 30).toUpperCase();
  const trainClass = (train.classes ?? []).find(
    (trainClass) => String(trainClass.code ?? '').toUpperCase() === classCodeInput,
  );
  let classCode = classCodeInput;
  let className = cleanString(body.className, 60);
  let farePerSeat =
    typeof body.farePerSeat === 'number'
      ? body.farePerSeat
      : typeof body.fare === 'number'
        ? body.fare
        : NaN;

  if ((train.classes ?? []).length > 0) {
    if (!classCodeInput) {
      return fail(res, 400, 'VALIDATION_ERROR', 'classCode is required.');
    }
    if (!trainClass) {
      return fail(res, 400, 'VALIDATION_ERROR', 'classCode does not exist on this train.');
    }
    classCode = String(trainClass.code);
    className = String(trainClass.name ?? trainClass.code);
    farePerSeat = Number(trainClass.fare ?? 0);
  }
  if (!Number.isFinite(farePerSeat) || farePerSeat <= 0) {
    return fail(res, 400, 'VALIDATION_ERROR', 'A positive farePerSeat is required for this train.');
  }

  const session = sessionUser(res);
  const userId = session?.id && ObjectId.isValid(session.id)
    ? new ObjectId(session.id)
    : null;

  const now = new Date();
  const booking: Booking = {
    trainId,
    trainCode: String(train.code ?? ''),
    trainName: String(train.name ?? train.code ?? ''),
    date,
    origin: cleanString(body.origin, 120) || null,
    destination: cleanString(body.destination, 120) || null,
    departureTime: cleanString(body.departureTime, 10) || null,
    arrivalTime: cleanString(body.arrivalTime, 10) || null,
    classCode,
    className,
    farePerSeat,
    coachCode,
    seats: cleanSeats,
    passengers,
    contact: { mobile, email },
    userId,
    totalAmount: farePerSeat * cleanSeats.length,
    status: 'UNPAID',
    createdAt: now,
    updatedAt: now,
  };

  try {
    const result = await bookings.insertOne(booking);
    return res.status(201).json({
      _id: result.insertedId,
      bookingId: result.insertedId.toString(),
      ...booking,
    });
  } catch (err) {
    console.error(err);
    return fail(res, 500, 'INTERNAL_ERROR', 'Could not save the booking.');
  }
});

/** Pagination from ?page=&pageSize= (legacy ?limit= still accepted). */
function parsePageParams(req: Request): { page: number; pageSize: number } {
  const pageRaw = Number.parseInt(String(req.query.page ?? '1'), 10);
  const pageSizeRaw = Number.parseInt(
    String(req.query.pageSize ?? req.query.limit ?? '20'),
    10,
  );
  return {
    page: Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1,
    pageSize: Number.isFinite(pageSizeRaw)
      ? Math.min(100, Math.max(1, pageSizeRaw))
      : 20,
  };
}

// GET /bookings?email=...&status=...&page=1&pageSize=20
// Aggregation pipeline: $match (traveller/status filter) -> $sort (newest)
// -> $lookup (latest payment per booking) -> $project (response shape)
// -> $facet ($skip/$limit page + matching total in one round trip).
// Staff (operator/admin) see every booking and may filter by
// ?email=/?mobile=. Passengers only ever see their own bookings — the
// filter is forced server-side from the session, never from the query.
router.get('/', requireAuth, async (req: Request, res: Response) => {
  const user = sessionUser(res);
  const staff = isStaff(user);

  const email =
    typeof req.query.email === 'string'
      ? req.query.email.trim().toLowerCase()
      : '';
  const mobile =
    typeof req.query.mobile === 'string' ? req.query.mobile.trim() : '';
  const status =
    typeof req.query.status === 'string' ? req.query.status.trim() : '';
  const { page, pageSize } = parsePageParams(req);
  const skip = (page - 1) * pageSize;

  const and: Record<string, unknown>[] = [];
  const travellerConditions: Record<string, unknown>[] = [];
  if (staff) {
    if (email) travellerConditions.push({ 'contact.email': email });
    if (mobile) travellerConditions.push({ 'contact.mobile': mobile });
  } else {
    // Own bookings: created by this account, or (legacy) booked with
    // this account's email as the contact email.
    const ownerId = user?.id && ObjectId.isValid(user.id)
      ? new ObjectId(user.id)
      : null;
    if (ownerId) travellerConditions.push({ userId: ownerId });
    if (user?.email) {
      travellerConditions.push({ 'contact.email': user.email.toLowerCase() });
    }
  }
  if (travellerConditions.length > 0) and.push({ $or: travellerConditions });
  if (status) and.push({ status });
  const match = and.length > 0 ? { $and: and } : {};

  try {
    const [result] = await bookings
      .aggregate([
        { $match: match },
        { $sort: { createdAt: -1 } },
        {
          $lookup: {
            from: 'payments',
            let: { bid: '$_id' },
            pipeline: [
              { $match: { $expr: { $eq: ['$bookingId', '$$bid'] } } },
              { $sort: { createdAt: -1 } },
              { $limit: 1 },
            ],
            as: '_latestPayment',
          },
        },
        {
          $project: {
            _id: 1,
            trainId: 1,
            trainCode: 1,
            trainName: 1,
            date: 1,
            origin: 1,
            destination: 1,
            departureTime: 1,
            arrivalTime: 1,
            classCode: 1,
            className: 1,
            farePerSeat: 1,
            coachCode: 1,
            seats: 1,
            passengers: 1,
            contact: 1,
            totalAmount: 1,
            status: 1,
            pnr: 1,
            paidAt: 1,
            paidWith: 1,
            paymentMethod: 1,
            createdAt: 1,
            latestPayment: { $arrayElemAt: ['$_latestPayment', 0] },
          },
        },
        {
          $facet: {
            metadata: [{ $count: 'total' }],
            data: [{ $skip: skip }, { $limit: pageSize }],
          },
        },
      ])
      .toArray();

    const total = result?.metadata?.[0]?.total ?? 0;
    const list = result?.data ?? [];
    return res.json({
      count: total,
      total,
      page,
      pageSize,
      limit: pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      bookings: list,
    });
  } catch (err) {
    console.error(err);
    return fail(res, 500, 'INTERNAL_ERROR', 'Could not load bookings.');
  }
});

// GET /bookings/stats -> $group analytics for the admin activity page:
// counts/revenue by status, top trains by revenue, revenue by day.
router.get('/stats', requireStaff, async (_req: Request, res: Response) => {
  try {
    const [byStatus, byTrain, byDate] = await Promise.all([
      bookings
        .aggregate([
          {
            $group: {
              _id: '$status',
              count: { $sum: 1 },
              revenue: {
                $sum: {
                  $cond: [
                    { $in: ['$status', ['CONFIRMED', 'PAID']] },
                    '$totalAmount',
                    0,
                  ],
                },
              },
            },
          },
          { $sort: { _id: 1 } },
        ])
        .toArray(),
      bookings
        .aggregate([
          { $match: { status: 'CONFIRMED' } },
          {
            $group: {
              _id: { trainCode: '$trainCode', trainName: '$trainName' },
              bookings: { $sum: 1 },
              revenue: { $sum: '$totalAmount' },
            },
          },
          { $sort: { revenue: -1 } },
          { $limit: 5 },
        ])
        .toArray(),
      bookings
        .aggregate([
          { $match: { status: 'CONFIRMED' } },
          {
            $group: {
              _id: '$date',
              bookings: { $sum: 1 },
              revenue: { $sum: '$totalAmount' },
            },
          },
          { $sort: { _id: -1 } },
          { $limit: 7 },
        ])
        .toArray(),
    ]);

    const totalBookings = byStatus.reduce((sum, row) => sum + row.count, 0);
    const totalRevenue = byStatus.reduce((sum, row) => sum + row.revenue, 0);
    return res.json({ totalBookings, totalRevenue, byStatus, byTrain, byDate });
  } catch (err) {
    console.error(err);
    return fail(res, 500, 'INTERNAL_ERROR', 'Could not load booking statistics.');
  }
});

// PATCH /bookings/:id { status } -> admin/operator updates a booking status.
router.patch('/:id', requireStaff, async (req: Request, res: Response) => {
  const id = toId(String(req.params.id));
  if (!id) return fail(res, 400, 'INVALID_ID', 'Invalid booking id.');

  const status = (req.body ?? {}).status;
  if (
    typeof status !== 'string' ||
    !(BOOKING_STATUSES as readonly string[]).includes(status)
  ) {
    return fail(
      res,
      400,
      'VALIDATION_ERROR',
      `status must be one of: ${BOOKING_STATUSES.join(', ')}.`,
    );
  }

  try {
    const updated = await bookings.findOneAndUpdate(
      { _id: id },
      { $set: { status: status as BookingStatus, updatedAt: new Date() } },
      { returnDocument: 'after' },
    );
    if (!updated) return fail(res, 404, 'NOT_FOUND', 'Booking not found.');
    return res.json(updated);
  } catch (err) {
    console.error(err);
    return fail(res, 500, 'INTERNAL_ERROR', 'Could not update the booking.');
  }
});

// DELETE /bookings/:id -> remove a booking (admin dashboards).
router.delete('/:id', requireStaff, async (req: Request, res: Response) => {
  const id = toId(String(req.params.id));
  if (!id) return fail(res, 400, 'INVALID_ID', 'Invalid booking id.');

  try {
    const result = await bookings.deleteOne({ _id: id });
    if (result.deletedCount === 0) {
      return fail(res, 404, 'NOT_FOUND', 'Booking not found.');
    }
    return res.json({ deleted: true, id: String(id) });
  } catch (err) {
    console.error(err);
    return fail(res, 500, 'INTERNAL_ERROR', 'Could not delete the booking.');
  }
});

// GET /bookings/agg?date=YYYY-MM-DD&page=1&pageSize=10
// Confirmed revenue grouped by train + travel date:
// $match (confirmed, optional date) -> $group (revenue per train/day)
// -> $sort (biggest first) -> $skip/$limit (page) -> $project (shape).
router.get('/agg', requireStaff, async (req: Request, res: Response) => {
  const { page, pageSize: limit } = parsePageParams(req);
  const date =
    typeof req.query.date === 'string' ? req.query.date.trim() : '';
  const match: Record<string, unknown> = { status: 'CONFIRMED' };
  if (date) match.date = date;

  try {
    const result = await bookings
      .aggregate([
        { $match: match },
        {
          $group: {
            _id: { trainCode: '$trainCode', date: '$date' },
            trainName: { $first: '$trainName' },
            bookings: { $sum: 1 },
            revenue: { $sum: '$totalAmount' },
          },
        },
        { $sort: { revenue: -1 } },
        { $skip: (page - 1) * limit },
        { $limit: limit },
        {
          $project: {
            _id: 0,
            trainCode: '$_id.trainCode',
            date: '$_id.date',
            trainName: 1,
            bookings: 1,
            revenue: 1,
          },
        },
      ])
      .toArray();
    return res.json(result);
  } catch (err) {
    console.error(err);
    return fail(res, 500, 'INTERNAL_ERROR', 'Could not load booking aggregation.');
  }
});

// GET /bookings/:id -> one booking (used to verify / before payment).
// Owner or staff only.
router.get('/:id', requireAuth, async (req: Request, res: Response) => {
  const id = toId(String(req.params.id));
  if (!id) return fail(res, 400, 'INVALID_ID', 'Invalid booking id.');

  try {
    const booking = await bookings.findOne({ _id: id });
    if (!booking) return fail(res, 404, 'NOT_FOUND', 'Booking not found.');
    const user = sessionUser(res);
    if (!isStaff(user) && !ownsBooking(user, booking)) {
      return fail(res, 403, 'FORBIDDEN', 'This booking belongs to another account.');
    }
    return res.json(booking);
  } catch (err) {
    console.error(err);
    return fail(res, 500, 'INTERNAL_ERROR', 'Could not load the booking.');
  }
});




export const bookingsRouter = router;
