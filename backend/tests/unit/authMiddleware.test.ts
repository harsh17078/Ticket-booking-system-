import { describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import { Request, Response } from 'express';
import { requireAdmin, requireAuth } from '../../src/middleware/auth';
import { AppError } from '../../src/errors/AppError';

function createMockRes() {
  return {} as Response;
}

describe('Auth middleware', () => {
  it('rejects requests without a Bearer token', () => {
    const req = { headers: {} } as Request;
    const next = vi.fn();

    requireAuth(req, createMockRes(), next);

    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(AppError);
    expect((err as AppError).statusCode).toBe(401);
  });

  it('attaches user payload for a valid JWT', () => {
    const token = jwt.sign(
      { userId: 'user-1', email: 'u@example.com', role: 'USER' },
      process.env.JWT_SECRET as string
    );
    const req = { headers: { authorization: `Bearer ${token}` } } as Request;
    const next = vi.fn();

    requireAuth(req, createMockRes(), next);

    expect(next).toHaveBeenCalledWith();
    expect(req.user).toMatchObject({ userId: 'user-1', role: 'USER' });
  });

  it('rejects non-admin users in requireAdmin', () => {
    const req = { user: { userId: 'user-1', email: 'u@example.com', role: 'USER' } } as Request;
    const next = vi.fn();

    requireAdmin(req, createMockRes(), next);

    const err = next.mock.calls[0][0];
    expect(err).toBeInstanceOf(AppError);
    expect((err as AppError).statusCode).toBe(403);
  });

  it('allows admin users in requireAdmin', () => {
    const req = { user: { userId: 'admin-1', email: 'a@example.com', role: 'ADMIN' } } as Request;
    const next = vi.fn();

    requireAdmin(req, createMockRes(), next);

    expect(next).toHaveBeenCalledWith();
  });
});
