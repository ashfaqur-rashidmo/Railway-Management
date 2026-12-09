import { Router, type Request, type Response } from 'express';
import { ObjectId } from 'mongodb';
import SSLCommerzPayment from 'sslcommerz-lts';
import { db } from '../db.ts';

export const paymentsRouter = Router();

// SSLCommerz redirects back to these URLs after payment. Override with
// PAYMENT_CALLBACK_BASE_URL in server/.env for non-local deployments.
const callbackBaseUrl = (
  process.env.PAYMENT_CALLBACK_BASE_URL ?? 'http://localhost:5000'
).replace(/\/$/, '');

paymentsRouter.get('/', (_req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Payment service is running.',
    endpoints: {
      init: 'GET /payment/init',
    },
  });
});

type BookingForPayment = {
  _id?: ObjectId;
  trainName?: string;
  totalAmount?: number;
  status?: string;
  passengers?: { fullName?: string }[];
  contact?: { mobile?: string; email?: string };
};

// GET /payment/init?bookingId=... — starts an SSLCommerz payment session for
// a saved (UNPAID) booking and returns the gateway URL. Without bookingId it
// falls back to the demo session (amount/customer placeholders).
paymentsRouter.get('/init', async (req: Request, res: Response) => {
  const storeId = process.env.SSL_COMMERZ_STORE_ID;
  const storePassword = process.env.SSL_COMMERZ_STORE_PASS;

  const bookingIdParam =
    typeof req.query.bookingId === 'string' ? req.query.bookingId : '';
  let booking: BookingForPayment | null = null;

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
    if (booking.status !== 'UNPAID') {
      return res.status(409).json({
        success: false,
        message: `This booking is ${booking.status ?? 'not payable'} and cannot be paid again.`,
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
    total_amount: booking ? Number(booking.totalAmount ?? 0) : 100,
    currency: 'BDT',
    // Must be unique per payment attempt; a reused tran_id is rejected.
    tran_id: booking
      ? `${String(booking._id).slice(0, 12)}-${Date.now()}`
      : `TXN${Date.now()}`,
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
