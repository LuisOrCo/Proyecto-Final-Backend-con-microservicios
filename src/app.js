import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { ReporteController } from './controllers/reporteController.js';
import { createAuthMiddleware } from './middleware/authMiddleware.js';
import { errorMiddleware, notFoundMiddleware } from './middleware/errorMiddleware.js';
import { ReportePersonasFacade } from './patterns/reporteFacade.js';
import { createReporteRoutes } from './routes/reporteRoutes.js';
import { GestionClientService } from './services/gestionClientService.js';
import { JwtService } from './services/jwtService.js';
import { PdfGeneratorService } from './services/pdfGeneratorService.js';

export const createApp = (customDeps = {}) => {
  const app = express();

  const corsOrigins = env.corsOrigin === '*'
    ? '*'
    : env.corsOrigin.split(',').map((o) => o.trim());

  app.use(cors({ origin: corsOrigins }));
  app.use(express.json());

  app.get('/', (_req, res) => {
    res.status(200).json({
      servicio: 'srv-reportes',
      estado: 'activo',
      timestamp: new Date().toISOString()
    });
  });

  const jwtService = customDeps.jwtService || new JwtService();
  const authMiddleware = createAuthMiddleware(jwtService);

  const gestionClientService = customDeps.gestionClientService || new GestionClientService();
  const pdfGeneratorService = customDeps.pdfGeneratorService || new PdfGeneratorService();
  const reporteFacade = new ReportePersonasFacade({
    gestionClientService,
    pdfGeneratorService
  });

  app.use(
    '/api/reportes',
    authMiddleware,
    createReporteRoutes(new ReporteController(reporteFacade))
  );

  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
};
