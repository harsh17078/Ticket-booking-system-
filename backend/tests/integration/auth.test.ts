import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { resetDatabase } from '../helpers/testDb';

const app = createApp();

describe('Auth API', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns a JWT token', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Aarav Sharma',
        email: 'aarav@example.com',
        password: 'Password123!'
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Aarav Sharma',
        email: 'aarav@example.com',
        role: 'USER'
      });
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('ignores self-assigned ADMIN role during registration', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password123!',
        role: 'ADMIN'
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('USER');
    });

    it('rejects duplicate email with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Aarav Sharma',
        email: 'aarav@example.com',
        password: 'Password123!'
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Aarav Duplicate',
        email: 'aarav@example.com',
        password: 'Password123!'
      });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
    });

    it('rejects invalid input with 400 validation error', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'A',
        email: 'not-an-email',
        password: '123'
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('POST /api/auth/login', () => {
    it('authenticates valid credentials and returns a JWT token', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Priya Nair',
        email: 'priya@example.com',
        password: 'Password123!'
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'priya@example.com',
        password: 'Password123!'
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user.email).toBe('priya@example.com');
    });

    it('rejects wrong password with 401', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Priya Nair',
        email: 'priya@example.com',
        password: 'Password123!'
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'priya@example.com',
        password: 'WrongPassword!'
      });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('INVALID_CREDENTIALS');
    });
  });
});
