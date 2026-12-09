const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:5000';

async function request(path: string, options: RequestInit = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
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
  },
  payment: {
    init: (bookingId: string, paymentMethod?: string) =>
      request('/payment/init', {
        method: 'POST',
        body: JSON.stringify({ bookingId, ...(paymentMethod ? { paymentMethod } : {}) }),
      }) as Promise<PaymentInitResponse>,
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
  pnr?: string;
  paidAt?: string;
  paidWith?: string;
  paymentTranId?: string;
  paymentMethod?: string;
  createdAt?: string;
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
