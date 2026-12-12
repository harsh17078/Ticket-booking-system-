import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { prisma } from '../../src/db/prisma';
import { resetDatabase } from '../helpers/testDb';
import { createUserWithToken } from '../helpers/authHelper';

const app = createApp();

function futureIso(hoursFromNow: number): string {
  return new Date(Date.now() + hoursFromNow * 60 * 60 * 1000).toISOString();
}

describe('Bookings API', () => {
  let adminToken: string;
  let userToken: string;
  let otherUserToken: string;

  beforeEach(async () => {
    await resetDatabase();
    adminToken = (await createUserWithToken({ role: 'ADMIN', email: 'admin@test.com' })).token;
    userToken = (await createUserWithToken({ role: 'USER', email: 'buyer@test.com' })).token;
    otherUserToken = (await createUserWithToken({ role: 'USER', email: 'other@test.com' })).token;
  });

  async function createSampleEvent(overrides?: Partial<{
    eventCode: string;
    dateTime: string;
    ticketPrice: number;
    seatsAvailable: number;
  }>) {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: overrides?.eventCode ?? 'LIVE-01',
        name: 'Live Symphony',
        venue: 'Grand Hall',
        category: 'concert',
        dateTime: overrides?.dateTime ?? futureIso(48),
        ticketPrice: overrides?.ticketPrice ?? 750,
        seatsAvailable: overrides?.seatsAvailable ?? 10
      });

    return res.body.event;
  }

  describe('POST /api/events/:id/book', () => {
    it('books tickets, decrements seats, and snapshots price at booking time', async () => {
      const event = await createSampleEvent({ ticketPrice: 500, seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking).toMatchObject({
        eventId: event.id,
        tickets: 3,
        pricePerTicket: 500,
        totalPrice: 1500,
        status: 'confirmed'
      });

      const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updatedEvent?.seatsAvailable).toBe(7);

      // Updating ticketPrice later must not alter historical booking totalPrice
      await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: 900 });

      const myBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userToken}`);

      expect(myBookings.status).toBe(200);
      expect(myBookings.body.bookings[0].totalPrice).toBe(1500);
    });

    it('accepts boundary ticket counts (1 and exact remaining seats)', async () => {
      const event = await createSampleEvent({ seatsAvailable: 5 });

      const minRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });
      expect(minRes.status).toBe(201);

      const exactRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });
      expect(exactRes.status).toBe(201);

      const dbEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(dbEvent?.seatsAvailable).toBe(0);
    });

    it('rejects 0, negative, non-integer, and over-capacity tickets without changing seats', async () => {
      const event = await createSampleEvent({ seatsAvailable: 5 });

      for (const badTickets of [0, -2, 1.5, 6]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: badTickets });

        expect([400, 409]).toContain(res.status);
      }

      const dbEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(dbEvent?.seatsAvailable).toBe(5);
    });

    it('rejects booking for past or already-started events', async () => {
      const pastEvent = await createSampleEvent({
        eventCode: 'PAST-BOOK',
        dateTime: futureIso(-1),
        seatsAvailable: 10
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
    });

    it('prevents overselling under 20 concurrent booking requests for 5 seats', async () => {
      const event = await createSampleEvent({ eventCode: 'RACE-01', seatsAvailable: 5 });

      const requests = Array.from({ length: 20 }, () =>
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userToken}`)
          .send({ tickets: 1 })
      );

      const responses = await Promise.all(requests);
      const succeeded = responses.filter((r) => r.status === 201);
      const rejected = responses.filter((r) => r.status === 409);

      expect(succeeded).toHaveLength(5);
      expect(rejected).toHaveLength(15);

      const dbEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(dbEvent?.seatsAvailable).toBe(0);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows admin to add seats and blocks regular users', async () => {
      const event = await createSampleEvent({ seatsAvailable: 10 });

      const forbidden = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ seats: 50 });
      expect(forbidden.status).toBe(403);

      const res = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(res.status).toBe(200);
      expect(res.body.event.seatsAvailable).toBe(60);
      expect(res.body.event.totalSeats).toBe(60);
    });
  });

  describe('POST /api/bookings/:id/cancel & GET /api/bookings/me', () => {
    it('cancels booking, refunds seats, and blocks double cancel', async () => {
      const event = await createSampleEvent({ seatsAvailable: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 4 });

      const bookingId = bookRes.body.booking.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('cancelled');

      const dbEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(dbEvent?.seatsAvailable).toBe(10);

      const doubleCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(doubleCancel.status).toBe(409);
      expect(doubleCancel.body.error.code).toBe('ALREADY_CANCELLED');
    });

    it('rejects cancellation by a different user with 403', async () => {
      const event = await createSampleEvent({ seatsAvailable: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      const res = await request(app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${otherUserToken}`);

      expect(res.status).toBe(403);
    });

    it('rejects cancellation once the event has started', async () => {
      const event = await createSampleEvent({
        eventCode: 'START-CANCEL',
        dateTime: futureIso(2),
        seatsAvailable: 10
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 2 });

      await prisma.event.update({
        where: { id: event.id },
        data: { dateTime: new Date(Date.now() - 1000) }
      });

      const res = await request(app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
    });
  });
});
