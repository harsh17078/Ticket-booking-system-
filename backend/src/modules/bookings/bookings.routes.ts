import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middleware/auth';
import { PrismaBookingsRepository } from './bookings.repository';
import { BookingsService } from './bookings.service';
import { BookingsController } from './bookings.controller';

export function createBookingsRouter(): Router {
  const router = Router();
  const repo = new PrismaBookingsRepository();
  const service = new BookingsService(repo);
  const controller = new BookingsController(service);

  router.use(requireAuth);

  router.post('/events/:id/book', controller.book);
  router.post('/events/:id/add-seats', requireAdmin, controller.addSeats);
  router.get('/bookings/me', controller.listMine);
  router.post('/bookings/:id/cancel', controller.cancel);

  return router;
}
