import { describe, expect, it, vi } from 'vitest';
import { EventsService } from '../../src/modules/events/events.service';
import { IEventsRepository } from '../../src/modules/events/events.repository';
import { AppError } from '../../src/errors/AppError';

function createMockRepo(): IEventsRepository {
  return {
    create: vi.fn(),
    findById: vi.fn(),
    findByCode: vi.fn(),
    findUpcoming: vi.fn(),
    findAll: vi.fn(),
    search: vi.fn(),
    update: vi.fn(),
    delete: vi.fn()
  };
}

describe('EventsService (unit)', () => {
  it('rejects totalSeats update below already booked count', async () => {
    const repo = createMockRepo();
    vi.mocked(repo.findById).mockResolvedValue({
      id: 'evt-1',
      eventCode: 'CODE-1',
      name: 'Concert',
      venue: 'Arena',
      category: 'concert',
      dateTime: new Date(Date.now() + 86400000),
      ticketPrice: 500,
      totalSeats: 100,
      seatsAvailable: 60,
      createdAt: new Date(),
      updatedAt: new Date()
    });

    const service = new EventsService(repo);
    await expect(service.updateEvent('evt-1', { totalSeats: 30 })).rejects.toThrow(AppError);
    expect(repo.update).not.toHaveBeenCalled();
  });

  it('rejects inverted price range in search', async () => {
    const repo = createMockRepo();
    const service = new EventsService(repo);

    await expect(service.searchEvents({ minPrice: 1000, maxPrice: 500 })).rejects.toThrow(AppError);
    expect(repo.search).not.toHaveBeenCalled();
  });
});
