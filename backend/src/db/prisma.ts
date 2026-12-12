import { PrismaClient } from '@prisma/client';

export const prisma = new PrismaClient();

// Configure SQLite WAL mode and busy timeout so concurrent transactions queue safely.
void prisma
  .$queryRawUnsafe('PRAGMA journal_mode = WAL;')
  .then(() => prisma.$queryRawUnsafe('PRAGMA busy_timeout = 5000;'))
  .catch(() => {
    // Ignore when database file is not initialized yet
  });
