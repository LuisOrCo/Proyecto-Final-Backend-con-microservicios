import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { AuthController } from './controllers/authController.js';
import { createAuthMiddleware } from './middleware/authMiddleware.js';
import { errorMiddleware, notFoundMiddleware } from './middleware/errorMiddleware.js';
import { CuentaRepository } from './repositories/cuentaRepository.js';
import { TokenRepository } from './repositories/tokenRepository.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { AuthService } from './services/authService.js';
import { EmailService } from './services/emailService.js';
import { JwtService } from './services/jwtService.js';

export const createApp = (customDeps = {}) => {
  const app = express();

  const corsOrigins = env.corsOrigin === '*'
    ? '*'
    : env.corsOrigin.split(',').map((o) => o.trim());

  app.use(cors({ origin: corsOrigins }));
  app.use(express.json());
  app.use((req, _res, next) => {
    console.log(`[srv-autenticacion] ${req.method} ${req.path}`);
    next();
  });

  app.get('/', (_req, res) => {
    res.status(200).json({
      servicio: 'srv-autenticacion',
      estado: 'activo',
      timestamp: new Date().toISOString()
    });
  });

  const jwtService = customDeps.jwtService || new JwtService();
  const authService = customDeps.authService || new AuthService({
    cuentaRepository: customDeps.cuentaRepository || new CuentaRepository(),
    tokenRepository: customDeps.tokenRepository || new TokenRepository(),
    emailService: customDeps.emailService || new EmailService(),
    jwtService
  });

  const authController = new AuthController(authService);
  const authMiddleware = createAuthMiddleware(jwtService);

  app.use('/api/auth', createAuthRoutes({ authController, authMiddleware }));
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
};
