import { Router } from 'express';
import { requireAdmin, requireAuth } from '../../middleware/auth';
import { PrismaEventsRepository } from './events.repository';
import { EventsService } from './events.service';
import { EventsController } from './events.controller';

export function createEventsRouter(): Router {
  const router = Router();
  const repo = new PrismaEventsRepository();
  const service = new EventsService(repo);
  const controller = new EventsController(service);

  router.use(requireAuth);

  router.get('/', controller.list);
  router.get('/search', controller.search);
  router.post('/', requireAdmin, controller.create);
  router.put('/:id', requireAdmin, controller.update);
  router.delete('/:id', requireAdmin, controller.remove);

  return router;
}
