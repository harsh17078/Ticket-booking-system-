import { describe, expect, it, vi } from 'vitest';
import { BookingsService } from '../../src/modules/bookings/bookings.service';
import { IBookingsRepository } from '../../src/modules/bookings/bookings.repository';

describe('BookingsService (unit)', () => {
  it('delegates booking creation with current UTC timestamp', async () => {
    const mockRepo: IBookingsRepository = {
      bookTicketsAtomic: vi.fn().mockResolvedValue({ id: 'b-1', status: 'confirmed' }),
      addSeats: vi.fn(),
      findByUserId: vi.fn(),
      cancelBookingAtomic: vi.fn()
    };

    const service = new BookingsService(mockRepo);
    const result = await service.bookTickets('user-1', 'event-1', 2);

    expect(result).toEqual({ id: 'b-1', status: 'confirmed' });
    expect(mockRepo.bookTicketsAtomic).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'user-1',
        eventId: 'event-1',
        tickets: 2,
        now: expect.any(Date)
      })
    );
  });

  it('delegates cancellation with current UTC timestamp', async () => {
    const mockRepo: IBookingsRepository = {
      bookTicketsAtomic: vi.fn(),
      addSeats: vi.fn(),
      findByUserId: vi.fn(),
      cancelBookingAtomic: vi.fn().mockResolvedValue({ id: 'b-1', status: 'cancelled' })
    };

    const service = new BookingsService(mockRepo);
    const result = await service.cancelBooking('b-1', 'user-1');

    expect(result).toEqual({ id: 'b-1', status: 'cancelled' });
    expect(mockRepo.cancelBookingAtomic).toHaveBeenCalledWith(
      expect.objectContaining({
        bookingId: 'b-1',
        userId: 'user-1',
        now: expect.any(Date)
      })
    );
  });
});
