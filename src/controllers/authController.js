import { ValidationError } from '../utils/errors.js';

export class AuthController {
  #authService;

  constructor(authService) {
    this.#authService = authService;
  }

  registrar = async (req, res, next) => {
    try {
      const resultado = await this.#authService.registrar(req.body);
      res.status(201).json(resultado);
    } catch (error) {
      next(error);
    }
  };

  verificar = async (req, res, next) => {
    try {
      const input = req.method === 'GET' ? req.query : req.body;
      const resultado = await this.#authService.verificarCorreo(input);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  };

  reenviarVerificacion = async (req, res, next) => {
    try {
      const resultado = await this.#authService.reenviarVerificacion(req.body);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  };

  login = async (req, res, next) => {
    try {
      const resultado = await this.#authService.loginCorreo(req.body);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  };

  iniciarGoogle = async (_req, res, next) => {
    try {
      const url = await this.#authService.iniciarOAuth('google');
      res.redirect(url);
    } catch (error) {
      next(error);
    }
  };

  callbackGoogle = async (req, res, next) => {
    try {
      const redirectUrl = await this.#authService.procesarCallbackOAuth('google', req.query);
      res.redirect(redirectUrl);
    } catch (error) {
      next(error);
    }
  };

  iniciarFacebook = async (_req, res, next) => {
    try {
      const url = await this.#authService.iniciarOAuth('facebook');
      res.redirect(url);
    } catch (error) {
      next(error);
    }
  };

  callbackFacebook = async (req, res, next) => {
    try {
      const redirectUrl = await this.#authService.procesarCallbackOAuth('facebook', req.query);
      res.redirect(redirectUrl);
    } catch (error) {
      next(error);
    }
  };

  intercambiarTokenOAuth = async (req, res, next) => {
    try {
      const resultado = await this.#authService.intercambiarCodigoOAuth(req.body);
      res.status(200).json(resultado);
    } catch (error) {
      next(error);
    }
  };

  resultadoOAuth = (req, res, next) => {
    try {
      const codigo = typeof req.query.codigo === 'string' ? req.query.codigo.trim() : '';
      if (!codigo) {
        throw new ValidationError('No se recibió el código OAuth en la redirección', [
          { campo: 'codigo', mensaje: 'El parámetro codigo es obligatorio' }
        ]);
      }
      res.status(200).json({
        mensaje: 'Código OAuth recibido. Intercámbialo en POST /api/auth/oauth/token.',
        codigo
      });
    } catch (error) {
      next(error);
    }
  };

  perfil = async (req, res, next) => {
    try {
      const perfil = await this.#authService.obtenerPerfil(req.usuario.id);
      res.status(200).json({ cuenta: perfil });
    } catch (error) {
      next(error);
    }
  };
}
