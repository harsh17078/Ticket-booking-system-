import { z } from 'zod';

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(2, 'Event code is required').max(50),
  name: z.string().trim().min(2, 'Event name is required').max(150),
  venue: z.string().trim().min(2, 'Venue is required').max(150),
  category: z.string().trim().min(2, 'Category is required').max(50),
  dateTime: z.string().datetime({ message: 'Valid ISO-8601 UTC dateTime is required' }),
  ticketPrice: z.number().min(0, 'Ticket price cannot be negative'),
  seatsAvailable: z.number().int('Seats must be a whole number').min(1, 'Seats must be at least 1')
});

export const updateEventSchema = z
  .object({
    eventCode: z.string().trim().min(2).max(50).optional(),
    name: z.string().trim().min(2).max(150).optional(),
    venue: z.string().trim().min(2).max(150).optional(),
    category: z.string().trim().min(2).max(50).optional(),
    dateTime: z.string().datetime({ message: 'Valid ISO-8601 UTC dateTime is required' }).optional(),
    ticketPrice: z.number().min(0).optional(),
    seatsAvailable: z.number().int().min(0).optional(),
    totalSeats: z.number().int().min(1).optional()
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided for update'
  });

export const searchEventQuerySchema = z.object({
  name: z.string().trim().min(1).optional(),
  venue: z.string().trim().min(1).optional(),
  category: z.string().trim().min(1).optional(),
  fromDate: z.string().datetime().optional(),
  toDate: z.string().datetime().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional()
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type SearchEventQuery = z.infer<typeof searchEventQuerySchema>;
