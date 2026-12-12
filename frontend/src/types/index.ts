export type UserRole = 'USER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  totalSeats: number;
  seatsAvailable: number;
}

export interface BookingItem {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  pricePerTicket: number;
  totalPrice: number;
  status: 'confirmed' | 'cancelled';
  bookedAt: string;
  cancelledAt: string | null;
  event: EventItem;
}

export interface AuthResponse {
  user: User;
  token: string;
}
