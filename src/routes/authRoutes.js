import { Router } from 'express';

export const createAuthRoutes = ({ authController, authMiddleware }) => {
  const router = Router();

  router.post('/registro', authController.registrar);
  router.post('/verificar', authController.verificar);
  router.get('/verificar', authController.verificar);
  router.post('/reenviar-verificacion', authController.reenviarVerificacion);
  router.post('/login', authController.login);

  router.get('/google', authController.iniciarGoogle);
  router.get('/google/callback', authController.callbackGoogle);
  router.get('/facebook', authController.iniciarFacebook);
  router.get('/facebook/callback', authController.callbackFacebook);

  router.post('/oauth/token', authController.intercambiarTokenOAuth);
  router.get('/oauth/resultado', authController.resultadoOAuth);

  router.get('/perfil', authMiddleware, authController.perfil);

  return router;
};
