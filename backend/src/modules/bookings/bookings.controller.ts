import { NextFunction, Request, Response } from 'express';
import { addSeatsSchema, bookTicketsSchema } from './bookings.schema';
import { BookingsService } from './bookings.service';

export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  book = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { tickets } = bookTicketsSchema.parse(req.body);
      const booking = await this.bookingsService.bookTickets(
        req.user!.userId,
        String(req.params.id),
        tickets
      );
      res.status(201).json({ booking });
    } catch (err) {
      next(err);
    }
  };

  addSeats = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { seats } = addSeatsSchema.parse(req.body);
      const event = await this.bookingsService.addSeats(String(req.params.id), seats);
      res.status(200).json({ event });
    } catch (err) {
      next(err);
    }
  };

  listMine = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const bookings = await this.bookingsService.getMyBookings(req.user!.userId);
      res.status(200).json({ bookings });
    } catch (err) {
      next(err);
    }
  };

  cancel = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const booking = await this.bookingsService.cancelBooking(
        String(req.params.id),
        req.user!.userId
      );
      res.status(200).json({ booking });
    } catch (err) {
      next(err);
    }
  };
}
