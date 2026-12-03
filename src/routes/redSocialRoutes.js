import { Router } from 'express';

export const createRedSocialRoutes = (redSocialController) => {
  const router = Router();

  router.get('/', redSocialController.listar);
  router.post('/', redSocialController.crear);
  router.put('/:id', redSocialController.actualizar);
  router.delete('/:id', redSocialController.eliminar);

  return router;
};
