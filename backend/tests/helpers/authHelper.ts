import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { prisma } from '../../src/db/prisma';
import { env } from '../../src/config/env';

export async function createUserWithToken(options?: {
  name?: string;
  email?: string;
  role?: 'USER' | 'ADMIN';
}) {
  const role = options?.role ?? 'USER';
  const email =
    options?.email ?? `${role.toLowerCase()}-${Math.random().toString(36).slice(2, 8)}@test.com`;
  const passwordHash = await bcrypt.hash('Password123!', 10);

  const user = await prisma.user.create({
    data: {
      name: options?.name ?? `${role} User`,
      email,
      passwordHash,
      role
    }
  });

  const token = jwt.sign(
    { userId: user.id, email: user.email, role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn } as SignOptions
  );

  return { user, token };
}
