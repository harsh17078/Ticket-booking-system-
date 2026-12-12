import { User } from '@prisma/client';
import { prisma } from '../../db/prisma';

export interface IAuthRepository {
  findByEmail(email: string): Promise<User | null>;
  createUser(data: {
    name: string;
    email: string;
    passwordHash: string;
    role?: string;
  }): Promise<User>;
}

export class PrismaAuthRepository implements IAuthRepository {
  async findByEmail(email: string): Promise<User | null> {
    return prisma.user.findUnique({ where: { email } });
  }

  async createUser(data: {
    name: string;
    email: string;
    passwordHash: string;
    role?: string;
  }): Promise<User> {
    return prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash,
        role: data.role ?? 'USER'
      }
    });
  }
}
