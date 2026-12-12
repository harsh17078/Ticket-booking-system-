import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { User } from '@prisma/client';
import { env } from '../../config/env';
import { AppError } from '../../errors/AppError';
import { IAuthRepository } from './auth.repository';
import { LoginInput, RegisterInput } from './auth.schema';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
  createdAt: Date;
}

export interface AuthResponse {
  user: PublicUser;
  token: string;
}

export class AuthService {
  constructor(private readonly authRepo: IAuthRepository) {}

  async register(input: RegisterInput): Promise<AuthResponse> {
    const existing = await this.authRepo.findByEmail(input.email);
    if (existing) {
      throw new AppError(409, 'EMAIL_ALREADY_EXISTS', 'An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const created = await this.authRepo.createUser({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'USER'
    });

    return this.buildAuthResponse(created);
  }

  async login(input: LoginInput): Promise<AuthResponse> {
    const user = await this.authRepo.findByEmail(input.email);
    if (!user) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
    if (!passwordMatches) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    }

    return this.buildAuthResponse(user);
  }

  private buildAuthResponse(user: User): AuthResponse {
    const role = user.role === 'ADMIN' ? 'ADMIN' : 'USER';
    const token = jwt.sign(
      { userId: user.id, email: user.email, role },
      env.jwtSecret,
      { expiresIn: env.jwtExpiresIn } as SignOptions
    );

    return {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role,
        createdAt: user.createdAt
      },
      token
    };
  }
}
