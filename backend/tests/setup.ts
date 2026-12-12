import path from 'path';

const testDbPath = path.resolve(__dirname, '../prisma/test.db').replace(/\\/g, '/');
process.env.DATABASE_URL = `file:${testDbPath}?connection_limit=1`;
process.env.JWT_SECRET = 'test-jwt-secret-key';
process.env.JWT_EXPIRES_IN = '1h';
