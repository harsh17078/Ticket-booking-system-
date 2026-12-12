import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { errorHandler } from './middleware/errorHandler';
import { createAuthRouter } from './modules/auth/auth.routes';
import { createEventsRouter } from './modules/events/events.routes';
import { createBookingsRouter } from './modules/bookings/bookings.routes';
import { openApiSpec } from './docs/swagger';

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
  app.use('/api/auth', createAuthRouter());
  app.use('/api/events', createEventsRouter());
  app.use('/api', createBookingsRouter());

  app.use(errorHandler);

  return app;
}
