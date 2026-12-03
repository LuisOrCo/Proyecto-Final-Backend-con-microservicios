import { ValidationError } from '../utils/errors.js';
import { isValidEmail, normalizeEmail } from '../utils/validators.js';

/**
 * Entidad de dominio Cuenta con encapsulamiento mediante campos privados (#).
 */
export class Cuenta {
  #id;
  #correo;
  #nombre;
  #passwordHash;
  #verificada;
  #creadoEn;
  #actualizadoEn;

  constructor({
    id = null,
    correo,
    nombre,
    passwordHash = null,
    verificada = false,
    creadoEn = null,
    actualizadoEn = null
  }) {
    this.#id = id;
    this.correo = correo;
    this.nombre = nombre;
    this.#passwordHash = passwordHash;
    this.#verificada = Boolean(verificada);
    this.#creadoEn = creadoEn;
    this.#actualizadoEn = actualizadoEn;
  }

  get id() {
    return this.#id;
  }

  get correo() {
    return this.#correo;
  }

  set correo(valor) {
    const normalizado = normalizeEmail(valor);
    if (!isValidEmail(normalizado)) {
      throw new ValidationError('Correo inválido en entidad Cuenta', [
        { campo: 'correo', mensaje: 'Formato de correo inválido' }
      ]);
    }
    this.#correo = normalizado;
  }

  get nombre() {
    return this.#nombre;
  }

  set nombre(valor) {
    const limpio = typeof valor === 'string' ? valor.trim() : '';
    if (!limpio || limpio.length > 120) {
      throw new ValidationError('Nombre inválido en entidad Cuenta', [
        { campo: 'nombre', mensaje: 'El nombre debe tener entre 1 y 120 caracteres' }
      ]);
    }
    this.#nombre = limpio;
  }

  get passwordHash() {
    return this.#passwordHash;
  }

  set passwordHash(valor) {
    this.#passwordHash = valor || null;
  }

  get verificada() {
    return this.#verificada;
  }

  set verificada(valor) {
    this.#verificada = Boolean(valor);
  }

  get creadoEn() {
    return this.#creadoEn;
  }

  get actualizadoEn() {
    return this.#actualizadoEn;
  }

  /**
   * Serialización segura: nunca expone passwordHash ni secretos.
   */
  toJSON() {
    return {
      id: this.#id,
      correo: this.#correo,
      nombre: this.#nombre,
      verificada: this.#verificada,
      creadoEn: this.#creadoEn,
      actualizadoEn: this.#actualizadoEn
    };
  }
}
