import { Router } from 'express';
import { PrismaAuthRepository } from './auth.repository';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';

export function createAuthRouter(): Router {
  const router = Router();
  const repo = new PrismaAuthRepository();
  const service = new AuthService(repo);
  const controller = new AuthController(service);

  router.post('/register', controller.register);
  router.post('/login', controller.login);

  return router;
}
