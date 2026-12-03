import {
  EmailAuthStrategy,
  FacebookAuthStrategy,
  GoogleAuthStrategy
} from './authStrategy.js';
import { ValidationError } from '../utils/errors.js';

/**
 * Patrón Factory Method: construye la estrategia de autenticación según el método solicitado.
 */
export class AuthStrategyFactory {
  static crear(metodo, dependencias = {}) {
    switch (metodo) {
      case 'correo':
        return new EmailAuthStrategy({ cuentaRepository: dependencias.cuentaRepository });
      case 'google':
        return new GoogleAuthStrategy();
      case 'facebook':
        return new FacebookAuthStrategy();
      default:
        throw new ValidationError(`Método de autenticación no soportado: ${metodo}`, [
          { campo: 'metodo', mensaje: 'Los métodos válidos son correo, google o facebook' }
        ]);
    }
  }
}
