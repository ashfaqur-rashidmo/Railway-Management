const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:5000';

async function request(path: string, options: RequestInit = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    // Send the Better Auth session cookie so protected API routes
    // (e.g. payment init) can see who is signed in.
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const message = err?.error?.message || err?.message;
    throw new Error(message || `Request failed: ${res.status}`);
  }
  return res.json();
}

export const api = {
  stations: {
    list: () => request('/stations'),
    get: (id: string) => request(`/stations/${id}`),
    create: (body: Record<string, unknown>) =>
      request('/stations', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: Record<string, unknown>) =>
      request(`/stations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    delete: (id: string) => request(`/stations/${id}`, { method: 'DELETE' }),
  },
  trains: {
    list: () => request('/trains'),
    get: (id: string) => request(`/trains/${id}`),
    create: (body: Record<string, unknown>) =>
      request('/trains', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: string, body: Record<string, unknown>) =>
      request(`/trains/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      }),
    delete: (id: string) => request(`/trains/${id}`, { method: 'DELETE' }),
  },
  availability: {
    list: (params?: Record<string, string>) => {
      const qs = params ? `?${new URLSearchParams(params).toString()}` : '';
      return request(`/availability${qs}`);
    },
    get: (trainId: string) => request(`/availability/${trainId}`),
  },
  search: {
    trains: (params?: Record<string, string>) => {
      const qs = params ? `?${new URLSearchParams(params).toString()}` : '';
      return request(`/search${qs}`);
    },
  },
  bookings: {
    create: (body: CreateBookingPayload) =>
      request('/bookings', {
        method: 'POST',
        body: JSON.stringify(body),
      }) as Promise<CreateBookingResponse>,
    get: (bookingId: string) =>
      request(`/bookings/${encodeURIComponent(bookingId)}`) as Promise<BookingRecord>,
    // Bookings via the aggregation pipeline ($match/$sort/$lookup/$project
    // + $facet paging). Filter by email/mobile/status, page with $skip/$limit.
    list: (params: {
      email?: string;
      mobile?: string;
      status?: string;
      all?: boolean;
      page?: number;
      pageSize?: number;
      /** @deprecated use pageSize */
      limit?: number;
    }) => {
      const qs = new URLSearchParams(
        Object.entries(params)
          .filter(([, v]) => Boolean(v))
          .map(([k, v]) => [k, String(v)]) as [string, string][],
      );
      return request(`/bookings?${qs.toString()}`) as Promise<BookingListResponse>;
    },
    stats: () =>
      request('/bookings/stats') as Promise<BookingStatsResponse>,
    updateStatus: (id: string, status: string) =>
      request(`/bookings/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }) as Promise<BookingRecord>,
    delete: (id: string) =>
      request(`/bookings/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  },
  chat: {
    // Ask the AI assistant (server: GET /chat/general?message=...).
    send: (message: string) =>
      request(`/chat/general?message=${encodeURIComponent(message)}`) as Promise<ChatResponse>,
  },
  payment: {
    init: (bookingId: string, paymentMethod?: string) =>
      request('/payment/init', {
        method: 'POST',
        body: JSON.stringify({ bookingId, ...(paymentMethod ? { paymentMethod } : {}) }),
      }) as Promise<PaymentInitResponse>,
    list: () =>
      request('/payment/list') as Promise<{
        count: number;
        payments: PaymentRecordFront[];
      }>,
  },
};

export type BookingPassengerRecord = {
  seat: string;
  fullName: string;
  age: number;
  gender: string;
  nid?: string;
};

export type BookingRecord = {
  _id: string;
  trainId: string;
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
  passengers: BookingPassengerRecord[];
  contact: { mobile: string; email: string };
  totalAmount: number;
  status: string;
  /** Latest payment joined via $lookup (admin bookings list). */
  latestPayment?: PaymentRecordFront | null;
  pnr?: string;
  paidAt?: string;
  paidWith?: string;
  paymentTranId?: string;
  paymentMethod?: string;
  createdAt?: string;
};

export type PaymentRecordFront = {
  _id: string;
  bookingId: string;
  trainId?: string;
  tranId: string;
  bankTranId?: string | null;
  amount: number;
  currency: string;
  status: string;
  paidWith?: string | null;
  paymentMethod?: string | null;
  pnr?: string | null;
  createdAt?: string;
};

export type BookingListResponse = {
  /** Total matching bookings (all pages), from the $facet metadata. */
  count: number;
  total: number;
  page: number;
  pageSize: number;
  /** Alias of pageSize (kept for older callers). */
  limit: number;
  totalPages: number;
  bookings: BookingRecord[];
};

export type BookingStatsResponse = {
  totalBookings: number;
  totalRevenue: number;
  byStatus: { _id: string; count: number; revenue: number }[];
  byTrain: {
    _id: { trainCode: string; trainName: string };
    bookings: number;
    revenue: number;
  }[];
  byDate: { _id: string; bookings: number; revenue: number }[];
};

export type ChatResponse = {
  success: boolean;
  /** The assistant's reply text. */
  message: string;
  reply?: string;
};

export type PaymentInitResponse = {
  success: boolean;
  url?: string;
  message?: string;
};

export type CreateBookingPayload = {
  trainId: string;
  date: string;
  origin?: string;
  destination?: string;
  departureTime?: string;
  arrivalTime?: string;
  classCode: string;
  coachCode: string;
  seats: string[];
  passengers: {
    seat: string;
    fullName: string;
    age: number;
    gender: string;
    nid?: string;
  }[];
  contact: { mobile: string; email: string };
};

export type CreateBookingResponse = {
  _id: string;
  bookingId: string;
  status: string;
  totalAmount: number;
  [key: string]: unknown;
};
