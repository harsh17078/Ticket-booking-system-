import { execSync } from 'child_process';
import path from 'path';

export function setup(): void {
  const testDbPath = path.resolve(__dirname, '../prisma/test.db').replace(/\\/g, '/');
  execSync('npx prisma db push --skip-generate', {
    cwd: path.resolve(__dirname, '..'),
    env: {
      ...process.env,
      DATABASE_URL: `file:${testDbPath}?connection_limit=1`
    },
    stdio: 'pipe'
  });
}
