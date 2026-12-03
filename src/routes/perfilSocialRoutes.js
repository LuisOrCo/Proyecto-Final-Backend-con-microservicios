import { Router } from 'express';

export const createPerfilSocialRoutes = (perfilSocialController) => {
  const router = Router();

  router.get('/', perfilSocialController.listar);
  router.get('/usuario/:usuarioId', perfilSocialController.listarPorUsuario);
  router.post('/', perfilSocialController.crear);
  router.put('/:redSocialId/:usuarioId', perfilSocialController.actualizar);
  router.delete('/:redSocialId/:usuarioId', perfilSocialController.eliminar);

  return router;
};
