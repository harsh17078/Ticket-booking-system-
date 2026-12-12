import dotenv from 'dotenv';

dotenv.config();

export const env = {
  port: Number(process.env.PORT || 4001),
  databaseUrl: process.env.DATABASE_URL || 'file:./dev.db',
  jwtSecret: process.env.JWT_SECRET || 'local-dev-ticket-booking-secret-key-2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@eventhub.local',
  adminPassword: process.env.ADMIN_PASSWORD || 'AdminPassword123!'
};
