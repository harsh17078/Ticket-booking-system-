import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { resetDatabase } from '../helpers/testDb';
import { createUserWithToken } from '../helpers/authHelper';

const app = createApp();

function futureIso(hoursFromNow: number): string {
  return new Date(Date.now() + hoursFromNow * 60 * 60 * 1000).toISOString();
}

describe('Events API', () => {
  let adminToken: string;
  let userToken: string;

  beforeEach(async () => {
    await resetDatabase();
    adminToken = (await createUserWithToken({ role: 'ADMIN', email: 'admin@test.com' })).token;
    userToken = (await createUserWithToken({ role: 'USER', email: 'user@test.com' })).token;
  });

  describe('POST /api/events', () => {
    it('allows admin to create an event', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONF-2026',
          name: 'Tech Summit 2026',
          venue: 'Bengaluru Convention Center',
          category: 'conference',
          dateTime: futureIso(48),
          ticketPrice: 1499,
          seatsAvailable: 100
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'CONF-2026',
        name: 'Tech Summit 2026',
        seatsAvailable: 100,
        totalSeats: 100
      });
    });

    it('forbids non-admin users from creating an event', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'CONF-2026',
          name: 'Tech Summit 2026',
          venue: 'Bengaluru',
          category: 'conference',
          dateTime: futureIso(48),
          ticketPrice: 1499,
          seatsAvailable: 100
        });

      expect(res.status).toBe(403);
    });

    it('returns 409 when eventCode already exists', async () => {
      const payload = {
        eventCode: 'DUP-01',
        name: 'First Event',
        venue: 'Mumbai',
        category: 'concert',
        dateTime: futureIso(24),
        ticketPrice: 500,
        seatsAvailable: 50
      };

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      const duplicateRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, name: 'Second Event' });

      expect(duplicateRes.status).toBe(409);
      expect(duplicateRes.body.error.code).toBe('EVENT_CODE_EXISTS');
    });
  });

  describe('GET /api/events', () => {
    it('requires authentication', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('returns only upcoming events ordered by dateTime', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'PAST-01',
          name: 'Past Show',
          venue: 'Delhi',
          category: 'theatre',
          dateTime: futureIso(-5),
          ticketPrice: 300,
          seatsAvailable: 20
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'LATER-01',
          name: 'Later Show',
          venue: 'Pune',
          category: 'concert',
          dateTime: futureIso(72),
          ticketPrice: 800,
          seatsAvailable: 40
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'SOON-01',
          name: 'Soon Show',
          venue: 'Mumbai',
          category: 'sports',
          dateTime: futureIso(12),
          ticketPrice: 600,
          seatsAvailable: 30
        });

      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'SOON-01',
        'LATER-01'
      ]);
    });
  });

  describe('GET /api/events/search', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'ROCK-01',
          name: 'Indie Rock Night',
          venue: 'Mumbai Arena',
          category: 'concert',
          dateTime: futureIso(24),
          ticketPrice: 1200,
          seatsAvailable: 80
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONF-02',
          name: 'Cloud Architecture Conf',
          venue: 'Hyderabad Hub',
          category: 'conference',
          dateTime: futureIso(120),
          ticketPrice: 2500,
          seatsAvailable: 150
        });
    });

    it('filters case-insensitively by name, venue, category, date range and price range', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=rock')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].eventCode).toBe('ROCK-01');

      const byVenueAndPrice = await request(app)
        .get('/api/events/search?venue=hyderabad&minPrice=2000&maxPrice=3000')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenueAndPrice.status).toBe(200);
      expect(byVenueAndPrice.body.events).toHaveLength(1);
      expect(byVenueAndPrice.body.events[0].eventCode).toBe('CONF-02');

      const byDateRange = await request(app)
        .get(`/api/events/search?fromDate=${futureIso(10)}&toDate=${futureIso(48)}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDateRange.status).toBe(200);
      expect(byDateRange.body.events).toHaveLength(1);
      expect(byDateRange.body.events[0].eventCode).toBe('ROCK-01');
    });
  });

  describe('PUT & DELETE /api/events/:id', () => {
    it('updates an event and rejects duplicate eventCode on update with 409', async () => {
      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-1',
          name: 'Event One',
          venue: 'Venue A',
          category: 'sports',
          dateTime: futureIso(24),
          ticketPrice: 400,
          seatsAvailable: 25
        });

      const second = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'EVT-2',
          name: 'Event Two',
          venue: 'Venue B',
          category: 'theatre',
          dateTime: futureIso(36),
          ticketPrice: 500,
          seatsAvailable: 30
        });

      const conflict = await request(app)
        .put(`/api/events/${second.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-1' });
      expect(conflict.status).toBe(409);

      const updated = await request(app)
        .put(`/api/events/${first.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Event One Updated', ticketPrice: 450 });
      expect(updated.status).toBe(200);
      expect(updated.body.event.name).toBe('Event One Updated');
      expect(updated.body.event.ticketPrice).toBe(450);
    });

    it('allows admin to delete an event', async () => {
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DEL-1',
          name: 'Delete Me',
          venue: 'Venue',
          category: 'concert',
          dateTime: futureIso(24),
          ticketPrice: 100,
          seatsAvailable: 10
        });

      const del = await request(app)
        .delete(`/api/events/${created.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(del.status).toBe(200);

      const list = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(list.body.events).toHaveLength(0);
    });
  });
});
