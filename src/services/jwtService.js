import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { UnauthorizedError } from '../utils/errors.js';

export class JwtService {
  #secret;

  constructor(secret = env.jwtSecret) {
    this.#secret = secret;
  }

  verifyToken(token) {
    if (!this.#secret) {
      throw new Error('La variable de entorno JWT_SECRET es obligatoria');
    }

    try {
      return jwt.verify(token, this.#secret, { algorithms: ['HS256'] });
    } catch {
      throw new UnauthorizedError('Token inválido o expirado');
    }
  }
}
