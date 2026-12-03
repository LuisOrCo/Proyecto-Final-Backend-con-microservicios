import { Router } from 'express';

export const createUsuarioRoutes = (usuarioController) => {
  const router = Router();

  router.get('/', usuarioController.listar);
  router.get('/completo', usuarioController.listarCompletos);
  router.get('/:id', usuarioController.obtenerPorId);
  router.post('/', usuarioController.crear);
  router.put('/:id', usuarioController.actualizar);
  router.delete('/:id', usuarioController.eliminar);

  return router;
};
