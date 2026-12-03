import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { UnauthorizedError } from '../utils/errors.js';

export class JwtService {
  #secret;
  #expiresIn;

  constructor(secret = env.jwtSecret, expiresIn = env.jwtExpiresIn) {
    this.#secret = secret;
    this.#expiresIn = expiresIn;
  }

  signAccountToken(cuenta) {
    if (!this.#secret) {
      throw new Error('La variable de entorno JWT_SECRET es obligatoria');
    }

    return jwt.sign(
      {
        sub: cuenta.id,
        correo: cuenta.correo,
        nombre: cuenta.nombre
      },
      this.#secret,
      {
        algorithm: 'HS256',
        expiresIn: this.#expiresIn
      }
    );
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
