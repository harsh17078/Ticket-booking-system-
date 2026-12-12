import { NextFunction, Request, Response } from 'express';
import { createEventSchema, searchEventQuerySchema, updateEventSchema } from './events.schema';
import { EventsService } from './events.service';

export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  create = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = createEventSchema.parse(req.body);
      const event = await this.eventsService.createEvent(payload);
      res.status(201).json({ event });
    } catch (err) {
      next(err);
    }
  };

  list = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const includePast = req.query.includePast === 'true' && req.user?.role === 'ADMIN';
      const events = await this.eventsService.listUpcoming(includePast);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  search = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const query = searchEventQuerySchema.parse(req.query);
      const events = await this.eventsService.searchEvents(query);
      res.status(200).json({ events });
    } catch (err) {
      next(err);
    }
  };

  update = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const payload = updateEventSchema.parse(req.body);
      const event = await this.eventsService.updateEvent(String(req.params.id), payload);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  remove = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await this.eventsService.deleteEvent(String(req.params.id));
      res.status(200).json({ deleted: true, id: req.params.id });
    } catch (err) {
      next(err);
    }
  };
}
