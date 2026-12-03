import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { PerfilSocialController } from './controllers/perfilSocialController.js';
import { RedSocialController } from './controllers/redSocialController.js';
import { TelefonoController } from './controllers/telefonoController.js';
import { UsuarioController } from './controllers/usuarioController.js';
import { createAuthMiddleware } from './middleware/authMiddleware.js';
import { errorMiddleware, notFoundMiddleware } from './middleware/errorMiddleware.js';
import { PerfilSocialRepository } from './repositories/perfilSocialRepository.js';
import { RedSocialRepository } from './repositories/redSocialRepository.js';
import { TelefonoRepository } from './repositories/telefonoRepository.js';
import { UsuarioRepository } from './repositories/usuarioRepository.js';
import { createPerfilSocialRoutes } from './routes/perfilSocialRoutes.js';
import { createRedSocialRoutes } from './routes/redSocialRoutes.js';
import { createTelefonoRoutes } from './routes/telefonoRoutes.js';
import { createUsuarioRoutes } from './routes/usuarioRoutes.js';
import { JwtService } from './services/jwtService.js';
import { PerfilSocialService } from './services/perfilSocialService.js';
import { RedSocialService } from './services/redSocialService.js';
import { TelefonoService } from './services/telefonoService.js';
import { UsuarioService } from './services/usuarioService.js';

export const createApp = (customDeps = {}) => {
  const app = express();

  const corsOrigins = env.corsOrigin === '*'
    ? '*'
    : env.corsOrigin.split(',').map((o) => o.trim());

  app.use(cors({ origin: corsOrigins }));
  app.use(express.json());

  app.get('/', (_req, res) => {
    res.status(200).json({
      servicio: 'srv-gestion',
      estado: 'activo',
      timestamp: new Date().toISOString()
    });
  });

  const jwtService = customDeps.jwtService || new JwtService();
  const authMiddleware = createAuthMiddleware(jwtService);

  const usuarioRepository = customDeps.usuarioRepository || new UsuarioRepository();
  const telefonoRepository = customDeps.telefonoRepository || new TelefonoRepository();
  const redSocialRepository = customDeps.redSocialRepository || new RedSocialRepository();
  const perfilSocialRepository = customDeps.perfilSocialRepository || new PerfilSocialRepository();

  const usuarioService = new UsuarioService({
    usuarioRepository,
    telefonoRepository,
    perfilSocialRepository
  });
  const telefonoService = new TelefonoService({ telefonoRepository, usuarioRepository });
  const redSocialService = new RedSocialService({ redSocialRepository });
  const perfilSocialService = new PerfilSocialService({
    perfilSocialRepository,
    usuarioRepository,
    redSocialRepository
  });

  app.use('/api/usuarios', authMiddleware, createUsuarioRoutes(new UsuarioController(usuarioService)));
  app.use('/api/telefonos', authMiddleware, createTelefonoRoutes(new TelefonoController(telefonoService)));
  app.use('/api/redes-sociales', authMiddleware, createRedSocialRoutes(new RedSocialController(redSocialService)));
  app.use(
    '/api/perfiles-sociales',
    authMiddleware,
    createPerfilSocialRoutes(new PerfilSocialController(perfilSocialService))
  );

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
};
