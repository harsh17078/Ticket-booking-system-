import { Event } from '@prisma/client';
import { AppError } from '../../errors/AppError';
import { roundCurrency } from '../../utils/currency';
import { IEventsRepository } from './events.repository';
import { CreateEventInput, SearchEventQuery, UpdateEventInput } from './events.schema';

export class EventsService {
  constructor(private readonly eventsRepo: IEventsRepository) {}

  async createEvent(input: CreateEventInput): Promise<Event> {
    const existing = await this.eventsRepo.findByCode(input.eventCode);
    if (existing) {
      throw new AppError(409, 'EVENT_CODE_EXISTS', `Event code '${input.eventCode}' already exists`);
    }

    return this.eventsRepo.create({
      eventCode: input.eventCode,
      name: input.name,
      venue: input.venue,
      category: input.category,
      dateTime: new Date(input.dateTime),
      ticketPrice: roundCurrency(input.ticketPrice),
      totalSeats: input.seatsAvailable,
      seatsAvailable: input.seatsAvailable
    });
  }

  async listUpcoming(includePast = false): Promise<Event[]> {
    if (includePast) {
      return this.eventsRepo.findAll();
    }
    return this.eventsRepo.findUpcoming(new Date());
  }

  async searchEvents(query: SearchEventQuery): Promise<Event[]> {
    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      throw new AppError(400, 'INVALID_PRICE_RANGE', 'minPrice cannot exceed maxPrice');
    }

    if (query.fromDate && query.toDate && new Date(query.fromDate) > new Date(query.toDate)) {
      throw new AppError(400, 'INVALID_DATE_RANGE', 'fromDate cannot be after toDate');
    }

    return this.eventsRepo.search({
      name: query.name,
      venue: query.venue,
      category: query.category,
      fromDate: query.fromDate ? new Date(query.fromDate) : undefined,
      toDate: query.toDate ? new Date(query.toDate) : undefined,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice
    });
  }

  async updateEvent(id: string, input: UpdateEventInput): Promise<Event> {
    const existing = await this.eventsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
    }

    if (input.eventCode && input.eventCode !== existing.eventCode) {
      const codeOwner = await this.eventsRepo.findByCode(input.eventCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new AppError(409, 'EVENT_CODE_EXISTS', `Event code '${input.eventCode}' already exists`);
      }
    }

    // Preserve booked ticket count when an admin adjusts capacity after bookings exist.
    const bookedCount = Math.max(0, existing.totalSeats - existing.seatsAvailable);
    let totalSeats = existing.totalSeats;
    let seatsAvailable = existing.seatsAvailable;

    if (input.totalSeats !== undefined) {
      if (input.totalSeats < bookedCount) {
        throw new AppError(
          400,
          'CAPACITY_BELOW_BOOKED',
          `Total seats cannot be reduced below ${bookedCount} already booked tickets`
        );
      }
      totalSeats = input.totalSeats;
      seatsAvailable = totalSeats - bookedCount;
    } else if (input.seatsAvailable !== undefined) {
      seatsAvailable = input.seatsAvailable;
      totalSeats = bookedCount + seatsAvailable;
    }

    return this.eventsRepo.update(id, {
      ...(input.eventCode !== undefined ? { eventCode: input.eventCode } : {}),
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.venue !== undefined ? { venue: input.venue } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(input.dateTime !== undefined ? { dateTime: new Date(input.dateTime) } : {}),
      ...(input.ticketPrice !== undefined
        ? { ticketPrice: roundCurrency(input.ticketPrice) }
        : {}),
      totalSeats,
      seatsAvailable
    });
  }

  async deleteEvent(id: string): Promise<void> {
    const existing = await this.eventsRepo.findById(id);
    if (!existing) {
      throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
    }
    await this.eventsRepo.delete(id);
  }
}
