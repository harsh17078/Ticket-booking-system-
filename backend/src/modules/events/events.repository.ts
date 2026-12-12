import { Event, Prisma } from '@prisma/client';
import { prisma } from '../../db/prisma';

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  fromDate?: Date;
  toDate?: Date;
  minPrice?: number;
  maxPrice?: number;
}

export interface IEventsRepository {
  create(data: {
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: Date;
    ticketPrice: number;
    totalSeats: number;
    seatsAvailable: number;
  }): Promise<Event>;
  findById(id: string): Promise<Event | null>;
  findByCode(eventCode: string): Promise<Event | null>;
  findUpcoming(now: Date): Promise<Event[]>;
  findAll(): Promise<Event[]>;
  search(filters: EventSearchFilters): Promise<Event[]>;
  update(
    id: string,
    data: Partial<{
      eventCode: string;
      name: string;
      venue: string;
      category: string;
      dateTime: Date;
      ticketPrice: number;
      totalSeats: number;
      seatsAvailable: number;
    }>
  ): Promise<Event>;
  delete(id: string): Promise<void>;
}

export class PrismaEventsRepository implements IEventsRepository {
  async create(data: {
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: Date;
    ticketPrice: number;
    totalSeats: number;
    seatsAvailable: number;
  }): Promise<Event> {
    return prisma.event.create({ data });
  }

  async findById(id: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { id } });
  }

  async findByCode(eventCode: string): Promise<Event | null> {
    return prisma.event.findUnique({ where: { eventCode } });
  }

  async findUpcoming(now: Date): Promise<Event[]> {
    return prisma.event.findMany({
      where: { dateTime: { gt: now } },
      orderBy: { dateTime: 'asc' }
    });
  }

  async findAll(): Promise<Event[]> {
    return prisma.event.findMany({
      orderBy: { dateTime: 'asc' }
    });
  }

  async search(filters: EventSearchFilters): Promise<Event[]> {
    const where: Prisma.EventWhereInput = {};

    if (filters.name) {
      where.name = { contains: filters.name };
    }
    if (filters.venue) {
      where.venue = { contains: filters.venue };
    }
    if (filters.category) {
      where.category = { contains: filters.category };
    }
    if (filters.fromDate || filters.toDate) {
      where.dateTime = {
        ...(filters.fromDate ? { gte: filters.fromDate } : {}),
        ...(filters.toDate ? { lte: filters.toDate } : {})
      };
    }
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      where.ticketPrice = {
        ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
        ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {})
      };
    }

    return prisma.event.findMany({
      where,
      orderBy: { dateTime: 'asc' }
    });
  }

  async update(
    id: string,
    data: Partial<{
      eventCode: string;
      name: string;
      venue: string;
      category: string;
      dateTime: Date;
      ticketPrice: number;
      totalSeats: number;
      seatsAvailable: number;
    }>
  ): Promise<Event> {
    return prisma.event.update({
      where: { id },
      data
    });
  }

  async delete(id: string): Promise<void> {
    await prisma.event.delete({ where: { id } });
  }
}
