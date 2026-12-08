import { Router, type Request, type Response } from 'express';
import SSLCommerzPayment from 'sslcommerz-lts';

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

// GET /payment/init — starts an SSLCommerz payment session and returns the
// gateway URL. NOTE: amount/customer below are demo placeholders; wire them
// to the actual booking total and passenger when checkout is connected.
paymentsRouter.get('/init', async (_req: Request, res: Response) => {
  const storeId = process.env.SSL_COMMERZ_STORE_ID;
  const storePassword = process.env.SSL_COMMERZ_STORE_PASS;

  if (!storeId || !storePassword) {
    return res.status(500).json({
      success: false,
      message:
        'SSLCommerz credentials are not configured. Set SSL_COMMERZ_STORE_ID and SSL_COMMERZ_STORE_PASS in server/.env.',
    });
  }

  const data = {
    total_amount: 100,
    currency: 'BDT',
    // Must be unique per payment attempt; a reused tran_id is rejected.
    tran_id: `TXN${Date.now()}`,
    success_url: `${callbackBaseUrl}/payment/success`,
    fail_url: `${callbackBaseUrl}/payment/fail`,
    cancel_url: `${callbackBaseUrl}/payment/cancel`,
    ipn_url: `${callbackBaseUrl}/payment/ipn`,
    shipping_method: 'Courier',
    product_name: 'Computer.',
    product_category: 'Electronic',
    product_profile: 'general',
    cus_name: 'Customer Name',
    cus_email: 'customer@example.com',
    cus_add1: 'Dhaka',
    cus_add2: 'Dhaka',
    cus_city: 'Dhaka',
    cus_state: 'Dhaka',
    cus_postcode: '1000',
    cus_country: 'Bangladesh',
    cus_phone: '01711111111',
    cus_fax: '01711111111',
    ship_name: 'Customer Name',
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
