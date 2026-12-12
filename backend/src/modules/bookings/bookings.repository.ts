import { Booking, Event } from '@prisma/client';
import { prisma } from '../../db/prisma';
import { AppError } from '../../errors/AppError';
import { roundCurrency } from '../../utils/currency';

export type BookingWithEvent = Booking & { event: Event };

export interface IBookingsRepository {
  bookTicketsAtomic(params: {
    userId: string;
    eventId: string;
    tickets: number;
    now: Date;
  }): Promise<BookingWithEvent>;
  addSeats(eventId: string, seats: number): Promise<Event>;
  findByUserId(userId: string): Promise<BookingWithEvent[]>;
  cancelBookingAtomic(params: {
    bookingId: string;
    userId: string;
    now: Date;
  }): Promise<BookingWithEvent>;
}

export class PrismaBookingsRepository implements IBookingsRepository {
  async bookTicketsAtomic(params: {
    userId: string;
    eventId: string;
    tickets: number;
    now: Date;
  }): Promise<BookingWithEvent> {
    return prisma.$transaction(async (tx) => {
      // Execute the conditional write first so SQLite acquires a write lock upfront
      // instead of deadlocking while upgrading concurrent read transactions.
      const updated = await tx.event.updateMany({
        where: {
          id: params.eventId,
          seatsAvailable: { gte: params.tickets },
          dateTime: { gt: params.now }
        },
        data: {
          seatsAvailable: { decrement: params.tickets }
        }
      });

      const event = await tx.event.findUnique({ where: { id: params.eventId } });
      if (!event) {
        throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
      }

      if (updated.count === 0) {
        if (event.dateTime <= params.now) {
          throw new AppError(
            400,
            'EVENT_ALREADY_STARTED',
            'Cannot book tickets for a past or already started event'
          );
        }
        throw new AppError(
          409,
          'INSUFFICIENT_SEATS',
          `Only ${event.seatsAvailable} seats available for this event`
        );
      }

      const totalPrice = roundCurrency(event.ticketPrice * params.tickets);

      return tx.booking.create({
        data: {
          userId: params.userId,
          eventId: params.eventId,
          tickets: params.tickets,
          pricePerTicket: event.ticketPrice,
          totalPrice,
          status: 'confirmed',
          bookedAt: params.now
        },
        include: { event: true }
      });
    }, { maxWait: 15000, timeout: 15000 });
  }

  async addSeats(eventId: string, seats: number): Promise<Event> {
    const existing = await prisma.event.findUnique({ where: { id: eventId } });
    if (!existing) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
    }

    return prisma.event.update({
      where: { id: eventId },
      data: {
        seatsAvailable: { increment: seats },
        totalSeats: { increment: seats }
      }
    });
  }

  async findByUserId(userId: string): Promise<BookingWithEvent[]> {
    return prisma.booking.findMany({
      where: { userId },
      include: { event: true },
      orderBy: { bookedAt: 'desc' }
    });
  }

  async cancelBookingAtomic(params: {
    bookingId: string;
    userId: string;
    now: Date;
  }): Promise<BookingWithEvent> {
    return prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: params.bookingId },
        include: { event: true }
      });

      if (!booking) {
        throw new AppError(404, 'BOOKING_NOT_FOUND', 'Booking not found');
      }
      if (booking.userId !== params.userId) {
        throw new AppError(403, 'FORBIDDEN', 'Only the booking owner can cancel this booking');
      }
      if (booking.status === 'cancelled') {
        throw new AppError(409, 'ALREADY_CANCELLED', 'Booking has already been cancelled');
      }
      if (booking.event.dateTime <= params.now) {
        throw new AppError(
          400,
          'EVENT_ALREADY_STARTED',
          'Bookings cannot be cancelled after the event has started'
        );
      }

      const cancelled = await tx.booking.updateMany({
        where: { id: params.bookingId, status: 'confirmed' },
        data: { status: 'cancelled', cancelledAt: params.now }
      });

      if (cancelled.count === 0) {
        throw new AppError(409, 'ALREADY_CANCELLED', 'Booking has already been cancelled');
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } }
      });

      return tx.booking.findUniqueOrThrow({
        where: { id: params.bookingId },
        include: { event: true }
      });
    }, { maxWait: 15000, timeout: 15000 });
  }
}
