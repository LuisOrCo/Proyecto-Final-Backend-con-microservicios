import { Router } from 'express';

export const createTelefonoRoutes = (telefonoController) => {
  const router = Router();

  router.get('/', telefonoController.listar);
  router.get('/usuario/:usuarioId', telefonoController.listarPorUsuario);
  router.post('/', telefonoController.crear);
  router.put('/:id', telefonoController.actualizar);
  router.delete('/:id', telefonoController.eliminar);

  return router;
};
