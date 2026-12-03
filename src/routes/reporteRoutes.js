import { Router } from 'express';

export const createReporteRoutes = (reporteController) => {
  const router = Router();
  router.get('/personas', reporteController.generarPersonasPdf);
  return router;
};
