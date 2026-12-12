import { AuthResponse, BookingItem, EventItem } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

export class ApiClientError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem('token');
  const headers = new Headers(options.headers);

  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = data?.error;
    throw new ApiClientError(
      res.status,
      err?.code || 'REQUEST_FAILED',
      err?.message || 'Something went wrong'
    );
  }

  return data as T;
}

export const api = {
  register(payload: { name: string; email: string; password: string }) {
    return request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  login(payload: { email: string; password: string }) {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  listEvents(includePast = false) {
    const qs = includePast ? '?includePast=true' : '';
    return request<{ events: EventItem[] }>(`/events${qs}`);
  },

  searchEvents(params: Record<string, string>) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value.trim() !== '') {
        searchParams.set(key, value.trim());
      }
    });
    const qs = searchParams.toString();
    return request<{ events: EventItem[] }>(`/events/search${qs ? `?${qs}` : ''}`);
  },

  createEvent(payload: {
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
    seatsAvailable: number;
  }) {
    return request<{ event: EventItem }>('/events', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  updateEvent(
    id: string,
    payload: Partial<{
      eventCode: string;
      name: string;
      venue: string;
      category: string;
      dateTime: string;
      ticketPrice: number;
      seatsAvailable: number;
    }>
  ) {
    return request<{ event: EventItem }>(`/events/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },

  deleteEvent(id: string) {
    return request<{ deleted: boolean; id: string }>(`/events/${id}`, {
      method: 'DELETE'
    });
  },

  addSeats(id: string, seats: number) {
    return request<{ event: EventItem }>(`/events/${id}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats })
    });
  },

  bookTickets(eventId: string, tickets: number) {
    return request<{ booking: BookingItem }>(`/events/${eventId}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets })
    });
  },

  getMyBookings() {
    return request<{ bookings: BookingItem[] }>('/bookings/me');
  },

  cancelBooking(bookingId: string) {
    return request<{ booking: BookingItem }>(`/bookings/${bookingId}/cancel`, {
      method: 'POST'
    });
  }
};
