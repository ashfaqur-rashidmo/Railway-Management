/// <reference path="./sslcommerz-lts.d.ts" />
import { randomBytes } from 'node:crypto';
import { Router, type Request, type Response } from 'express';
import { ObjectId } from 'mongodb';
import SSLCommerzPayment from 'sslcommerz-lts';
import { db } from '../db.ts';
import { requireAdmin, requireAuth } from '../middleware/auth.ts';

export const paymentsRouter = Router();

// SSLCommerz POSTs callbacks to THIS server, so its base stays :5000.
const callbackBaseUrl = (
  process.env.NEXT_PUBLIC_SERVER_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

// The customer-facing app; payment callbacks redirect the browser here.
const clientBaseUrl = (
  process.env.NEXT_PUBLIC_CLIENT_URL ?? 'http://localhost:3000'
).replace(/\/$/, '');

// GET /payment/list -> recent payment records (admin only).
paymentsRouter.get('/list', requireAdmin, async (_req: Request, res: Response) => {
  try {
    const payments = await db
      .collection<PaymentRecord>('payments')
      .find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();
    return res.json({ count: payments.length, payments });
  } catch (err) {
    console.error('Could not load payments:', err);
    return res.status(500).json({ success: false, message: 'Could not load payments.' });
  }
});

// GET /payment (alias /payments) -> service info + all payment records,
// newest first (max 100). Payment data is admin-only.
paymentsRouter.get('/', requireAdmin, async (_req: Request, res: Response) => {
  try {
    const payments = await db
      .collection<PaymentRecord>('payments')
      .find({})
      .sort({ createdAt: -1 })
      .limit(100)
      .toArray();
    return res.json({
      success: true,
      message: 'Payment service is running.',
      endpoints: {
        init: 'POST /payment/init',
        list: 'GET /payment/list',
      },
      count: payments.length,
      payments,
    });
  } catch (err) {
    console.error('Could not load payments:', err);
    return res.status(500).json({ success: false, message: 'Could not load payments.' });
  }
});

type BookingForPayment = {
  _id?: ObjectId;
  trainId?: ObjectId;
  trainName?: string;
  farePerSeat?: number;
  seats?: string[];
  totalAmount?: number;
  status?: string;
  paymentTranId?: string;
  paymentMethod?: string;
  pnr?: string;
  passengers?: { fullName?: string }[];
  userId?: ObjectId | string | null;
  contact?: { mobile?: string; email?: string };
};

/** Total payable for a booking, always recomputed server-side. */
function bookingTotalAmount(booking: BookingForPayment): number {
  const farePerSeat = Number(booking.farePerSeat ?? 0);
  const seatCount = booking.seats?.length ?? 0;
  if (Number.isFinite(farePerSeat) && farePerSeat > 0 && seatCount > 0) {
    return farePerSeat * seatCount;
  }
  return Number(booking.totalAmount ?? 0);
}

const PAYMENT_METHODS = ['bkash', 'nagad', 'card', 'netbanking'] as const;

type PaymentStatus = 'SUCCESS' | 'FAILED' | 'CANCELLED';

type PaymentRecord = {
  _id?: ObjectId;
  bookingId: ObjectId;
  trainId?: ObjectId;
  tranId: string;
  bankTranId: string | null;
  valId: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  gatewayStatus: string | null;
  paidWith: string | null;
  paymentMethod: string | null;
  pnr: string | null;
  createdAt: Date;
};

// One record per gateway attempt outcome; the compound key also makes the
// browser success redirect + IPN (same tran, both SUCCESS) idempotent.
db.collection<PaymentRecord>('payments')
  .createIndex({ tranId: 1, status: 1 }, { unique: true })
  .catch((err) => console.error('Could not create the payments index:', err));
db.collection<PaymentRecord>('payments')
  .createIndex({ bookingId: 1, createdAt: -1 })
  .catch((err) => console.error('Could not create the payments booking index:', err));

/** Writes the payment outcome to the `payments` collection (once per tran+status). */
async function recordPayment(
  booking: BookingForPayment,
  params: Record<string, string>,
  status: PaymentStatus,
  pnr?: string,
): Promise<void> {
  const tranId = params.tran_id || booking.paymentTranId || '';
  if (!tranId || !booking._id) return;

  const payments = db.collection<PaymentRecord>('payments');
  const existing = await payments.findOne({ tranId, status });
  if (existing) return;

  const reportedAmount = Number.parseFloat((params.amount ?? '').replace(/,/g, ''));
  try {
    await payments.insertOne({
      bookingId: booking._id,
      trainId: booking.trainId,
      tranId,
      bankTranId: params.bank_tran_id || null,
      valId: params.val_id || null,
      amount: Number.isFinite(reportedAmount)
        ? reportedAmount
        : bookingTotalAmount(booking),
      currency: params.currency || 'BDT',
      status,
      gatewayStatus: params.status || null,
      paidWith: params.card_type || params.bank_type || null,
      paymentMethod: booking.paymentMethod ?? null,
      pnr: pnr ?? booking.pnr ?? null,
      createdAt: new Date(),
    });
  } catch (err) {
    // Duplicate-key races (success redirect + IPN together) are fine.
    if ((err as { code?: number }).code !== 11000) throw err;
  }
}

/**
 * Verifies a gateway callback (used inside both the success and IPN
 * handlers): reported status + amount must match the booking, and the
 * transaction is re-checked with SSLCommerz via validate({ val_id }) —
 * the val_id the gateway sent must come back VALID for the same tran_id
 * and amount. Real gateway callbacks always carry a val_id; without one
 * the payment is not trusted.
 */
async function isGatewayPaymentValid(
  booking: BookingForPayment,
  params: Record<string, string>,
): Promise<boolean> {
  if ((params.status ?? '').toUpperCase() !== 'VALID') return false;

  const expectedAmount = bookingTotalAmount(booking);
  const reportedAmount = Number.parseFloat((params.amount ?? '').replace(/,/g, ''));
  if (
    !Number.isFinite(reportedAmount) ||
    Math.round(reportedAmount) !== Math.round(expectedAmount)
  ) {
    return false;
  }

  if (!params.val_id) return false;

  const storeId = process.env.SSL_COMMERZ_STORE_ID;
  const storePassword = process.env.SSL_COMMERZ_STORE_PASS;
  if (!storeId || !storePassword) return false;

  try {
    const sslcz = new SSLCommerzPayment(
      storeId,
      storePassword,
      process.env.SSL_COMMERZ_STORE_LIVE === 'true',
    );
    const validation = await sslcz.validate({ val_id: params.val_id });
    // The validation API reports "VALIDATED" on success (callback params
    // use "VALID"); accept both spellings.
    const validationStatus = (validation.status ?? '').toUpperCase();
    if (validationStatus !== 'VALID' && validationStatus !== 'VALIDATED') return false;
    if (validation.tran_id && validation.tran_id !== params.tran_id) return false;
    const validatedAmount = Number.parseFloat(
      String(validation.amount ?? '').replace(/,/g, ''),
    );
    return (
      Number.isFinite(validatedAmount) &&
      Math.round(validatedAmount) === Math.round(expectedAmount)
    );
  } catch (err) {
    console.error('SSLCommerz validation failed:', err);
    return false;
  }
}

const PNR_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generatePnr(): string {
  const bytes = randomBytes(6);
  return Array.from(bytes, (byte) => PNR_ALPHABET[byte % PNR_ALPHABET.length]).join('');
}

async function uniquePnr(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const pnr = generatePnr();
    const existing = await db.collection<BookingForPayment>('bookings').findOne({ pnr });
    if (!existing) return pnr;
  }
  return generatePnr();
}

function callbackParams(req: Request): Record<string, string> {
  const merged: Record<string, string> = {};
  for (const source of [req.query, req.body]) {
    if (source && typeof source === 'object') {
      for (const [key, value] of Object.entries(source as Record<string, unknown>)) {
        if (typeof value === 'string') merged[key] = value;
      }
    }
  }
  return merged;
}

function ticketUrl(booking: BookingForPayment): string {
  // Browser landing after the gateway callback: the client's success page
  // checks the booking is CONFIRMED, then forwards to the ticket page.
  return `${clientBaseUrl}/payment/success?bookingId=${String(booking._id)}`;
}

function paymentUrl(booking: BookingForPayment, outcome: string): string {
  return `${clientBaseUrl}/searchTrain/${String(booking.trainId)}/payment/failure?bookingId=${String(booking._id)}&payment=${outcome}`;
}

/** Marks a booking CONFIRMED (idempotent) when the gateway reports VALID. */
async function confirmBooking(
  booking: BookingForPayment,
  params: Record<string, string>,
): Promise<void> {
  const pnr = booking.pnr ?? (await uniquePnr());
  const update: Record<string, unknown> = {
    status: 'CONFIRMED',
    paidAt: booking.status === 'CONFIRMED' ? undefined : new Date(),
    paidWith: params.card_type || params.bank_type || 'SSLCommerz',
    pnr,
    updatedAt: new Date(),
  };
  for (const [key, value] of Object.entries(update)) {
    if (value === undefined) delete update[key];
  }
  await db
    .collection<BookingForPayment>('bookings')
    .updateOne({ _id: booking._id }, { $set: update });

  // The money trail: one `payments` document per successful transaction.
  await recordPayment(booking, params, 'SUCCESS', pnr);
}

// POST /payment/init { bookingId, paymentMethod? } — requires a signed-in
// session (any role). Starts an SSLCommerz payment session for a saved
// (UNPAID) booking and returns the gateway URL.
// The server pulls the booking itself: amount, passenger and contact all
// come from the database, never from client-sent values (only the booking
// reference and the traveller's preferred method come in the body).
// Without bookingId it falls back to the demo session (placeholders).
paymentsRouter.post('/init', requireAuth, async (req: Request, res: Response) => {
  const storeId = process.env.SSL_COMMERZ_STORE_ID;
  const storePassword = process.env.SSL_COMMERZ_STORE_PASS;

  const body = (req.body ?? {}) as Record<string, unknown>;
  const bookingIdParam =
    typeof body.bookingId === 'string' ? body.bookingId : '';

  const paymentMethodParam =
    typeof body.paymentMethod === 'string' && body.paymentMethod !== ''
      ? body.paymentMethod
      : null;
  if (
    paymentMethodParam !== null &&
    !(PAYMENT_METHODS as readonly string[]).includes(paymentMethodParam)
  ) {
    return res.status(400).json({
      success: false,
      message: `paymentMethod must be one of: ${PAYMENT_METHODS.join(', ')}.`,
    });
  }

  let booking: BookingForPayment | null = null;
  let serverTotalAmount = 0;

  if (bookingIdParam) {
    if (!ObjectId.isValid(bookingIdParam)) {
      return res.status(400).json({ success: false, message: 'Invalid bookingId.' });
    }
    try {
      booking = await db
        .collection<BookingForPayment>('bookings')
        .findOne({ _id: new ObjectId(bookingIdParam) });
    } catch (err) {
      console.error('Could not load booking for payment:', err);
      return res.status(500).json({ success: false, message: 'Could not load the booking.' });
    }
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found.' });
    }
    // Only the booking's owner (or staff) may pay for it.
    const payer = res.locals.user as
      | { id?: string; role?: string; email?: string }
      | undefined;
    const isStaff = payer?.role === 'OPERATOR' || payer?.role === 'ADMIN';
    const isOwner =
      Boolean(payer?.id) && booking.userId != null && String(booking.userId) === payer?.id;
    const isContact =
      Boolean(payer?.email) &&
      booking.contact?.email?.toLowerCase() === payer?.email?.toLowerCase();
    if (!isStaff && !isOwner && !isContact) {
      return res.status(403).json({
        success: false,
        message: 'This booking belongs to another account.',
      });
    }
    if (booking.status !== 'UNPAID') {
      return res.status(409).json({
        success: false,
        message: `This booking is ${booking.status ?? 'not payable'} and cannot be paid again.`,
      });
    }

    // Recompute what must be paid from the stored fare and seats.
    serverTotalAmount = bookingTotalAmount(booking);
    if (!(serverTotalAmount > 0)) {
      return res.status(400).json({
        success: false,
        message: 'This booking has no payable amount.',
      });
    }
  }

  if (!storeId || !storePassword) {
    return res.status(500).json({
      success: false,
      message:
        'SSLCommerz credentials are not configured. Set SSL_COMMERZ_STORE_ID and SSL_COMMERZ_STORE_PASS in server/.env.',
    });
  }

  const leadPassenger = booking?.passengers?.[0];
  const data = {
    total_amount: booking ? serverTotalAmount : 100,
    currency: 'BDT',
    // Unique per API call (random suffix, not just a timestamp); a reused
    // tran_id is rejected by the gateway.
    tran_id: booking
      ? `${String(booking._id).slice(0, 8)}-${randomBytes(8).toString('hex')}`
      : `TXN${randomBytes(8).toString('hex')}`,
    success_url: `${callbackBaseUrl}/payment/success`,
    fail_url: `${callbackBaseUrl}/payment/fail`,
    cancel_url: `${callbackBaseUrl}/payment/cancel`,
    ipn_url: `${callbackBaseUrl}/payment/ipn`,
    shipping_method: 'Courier',
    product_name: booking
      ? `${booking.trainName ?? 'Train'} ticket`
      : 'Computer.',
    product_category: booking ? 'Transportation' : 'Electronic',
    product_profile: 'general',
    cus_name: leadPassenger?.fullName || 'Customer Name',
    cus_email: booking?.contact?.email || 'customer@example.com',
    cus_add1: 'Dhaka',
    cus_add2: 'Dhaka',
    cus_city: 'Dhaka',
    cus_state: 'Dhaka',
    cus_postcode: '1000',
    cus_country: 'Bangladesh',
    cus_phone: booking?.contact?.mobile
      ? `0${booking.contact.mobile}`
      : '01711111111',
    cus_fax: '01711111111',
    ship_name: leadPassenger?.fullName || 'Customer Name',
    ship_add1: 'Dhaka',
    ship_add2: 'Dhaka',
    ship_city: 'Dhaka',
    ship_state: 'Dhaka',
    ship_postcode: '1000',
    ship_country: 'Bangladesh',
  };

  const sslcz = new SSLCommerzPayment(
    storeId,
    storePassword,
    process.env.SSL_COMMERZ_STORE_LIVE === 'true',
  );

  try {
    const apiResponse = await sslcz.init(data);
    const gatewayPageUrl = apiResponse.GatewayPageURL;

    if (!gatewayPageUrl) {
      return res.status(502).json({
        success: false,
        message: 'SSLCommerz did not return a payment URL.',
        api: apiResponse,
      });
    }

    // Remember this attempt (tran, chosen method, recomputed total) so the
    // callbacks below can find the booking and verify the amount paid.
    if (booking) {
      try {
        await db
          .collection<BookingForPayment>('bookings')
          .updateOne(
            { _id: booking._id },
            {
              $set: {
                paymentTranId: data.tran_id,
                totalAmount: serverTotalAmount,
                ...(paymentMethodParam
                  ? { paymentMethod: paymentMethodParam }
                  : {}),
                updatedAt: new Date(),
              },
            },
          );
      } catch (err) {
        console.error('Could not store payment tran_id:', err);
      }
    }

    console.log('Redirecting to: ', gatewayPageUrl);
    return res.json({
      success: true,
      url: gatewayPageUrl,
      ...(booking ? { bookingId: String(booking._id) } : {}),
      api: apiResponse,
    });
  } catch (err) {
    console.error('SSLCommerz payment init failed:', err);
    return res.status(502).json({
      success: false,
      message: 'Could not start the SSLCommerz payment.',
      error: err instanceof Error ? err.message : String(err),
    });
  }
});

// --- Gateway callbacks -------------------------------------------------
// SSLCommerz POSTs form data here and expects a browser redirect back to
// the app: success -> ticket page, fail/cancel -> payment page.


async function findBookingByTranId(tranId: string): Promise<BookingForPayment | null> {
  if (!tranId) return null;
  return db
    .collection<BookingForPayment>('bookings')
    .findOne({ paymentTranId: tranId });
}

function handleGatewayResult(outcome: 'success' | 'failed' | 'cancelled') {
  return async (req: Request, res: Response) => {
    const params = callbackParams(req);
    try {
      const booking = await findBookingByTranId(params.tran_id ?? '');
      if (!booking) {
        return res.redirect(`${process.env.NEXT_PUBLIC_SERVER_URL}/searchTrain?payment=${outcome}`);
      }

      if (outcome === 'success') {
        if (await isGatewayPaymentValid(booking, params)) {
          await confirmBooking(booking, params);
        } else {
          await recordPayment(booking, params, 'FAILED');
          return res.redirect(paymentUrl(booking, 'failed'));
        }
        return res.redirect(ticketUrl(booking));
      }

      await recordPayment(
        booking,
        params,
        outcome === 'cancelled' ? 'CANCELLED' : 'FAILED',
      );
      return res.redirect(paymentUrl(booking, outcome));
    } catch (err) {
      console.error(`Payment ${outcome} callback failed:`, err);
      return res.redirect(`${process.env.NEXT_PUBLIC_SERVER_URL}/payment/success?payment=${outcome}`);
    }
  };
}

paymentsRouter.post('/success', handleGatewayResult('success'));
paymentsRouter.get('/success', handleGatewayResult('success'));
paymentsRouter.post('/fail', handleGatewayResult('failed'));
paymentsRouter.get('/fail', handleGatewayResult('failed'));
paymentsRouter.post('/cancel', handleGatewayResult('cancelled'));
paymentsRouter.get('/cancel', handleGatewayResult('cancelled'));

// IPN is the server-to-server confirmation; the browser redirect above is
// only a convenience. Confirm the booking here too and answer 200.
paymentsRouter.post('/ipn', async (req: Request, res: Response) => {
  const params = callbackParams(req);
  try {
    const booking = await findBookingByTranId(params.tran_id ?? '');
    if (booking && (await isGatewayPaymentValid(booking, params))) {
      await confirmBooking(booking, params);
    }
    return res.status(200).json({ received: true });
  } catch (err) {
    console.error('Payment IPN failed:', err);
    return res.status(500).json({ received: false });
  }
});
