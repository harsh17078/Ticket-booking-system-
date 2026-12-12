import { Event } from '@prisma/client';
import { BookingWithEvent, IBookingsRepository } from './bookings.repository';

export class BookingsService {
  constructor(private readonly bookingsRepo: IBookingsRepository) {}

  async bookTickets(userId: string, eventId: string, tickets: number): Promise<BookingWithEvent> {
    return this.bookingsRepo.bookTicketsAtomic({
      userId,
      eventId,
      tickets,
      now: new Date()
    });
  }

  async addSeats(eventId: string, seats: number): Promise<Event> {
    return this.bookingsRepo.addSeats(eventId, seats);
  }

  async getMyBookings(userId: string): Promise<BookingWithEvent[]> {
    return this.bookingsRepo.findByUserId(userId);
  }

  async cancelBooking(bookingId: string, userId: string): Promise<BookingWithEvent> {
    return this.bookingsRepo.cancelBookingAtomic({
      bookingId,
      userId,
      now: new Date()
    });
  }
}
