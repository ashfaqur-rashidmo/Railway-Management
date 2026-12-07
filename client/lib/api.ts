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
    throw new Error(err?.message || `Request failed: ${res.status}`);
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
};
