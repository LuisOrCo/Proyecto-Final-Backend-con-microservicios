import { UnauthorizedError } from '../utils/errors.js';

export const createAuthMiddleware = (jwtService) => (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Token de autorización no proporcionado');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new UnauthorizedError('Token de autorización vacío');
    }

    const payload = jwtService.verifyToken(token);
    req.usuario = {
      id: payload.sub,
      correo: payload.correo,
      nombre: payload.nombre
    };
    next();
  } catch (error) {
    next(error);
  }
};
