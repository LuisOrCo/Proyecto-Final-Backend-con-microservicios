import { ValidationError } from '../utils/errors.js';

export class RedSocial {
  #id;
  #nombre;
  #urlBase;

  constructor({ id = null, nombre, urlBase = null }) {
    this.#id = id;
    this.nombre = nombre;
    this.urlBase = urlBase;
  }

  get id() {
    return this.#id;
  }

  get nombre() {
    return this.#nombre;
  }

  set nombre(valor) {
    const limpio = typeof valor === 'string' ? valor.trim() : '';
    if (!limpio || limpio.length > 80) {
      throw new ValidationError('Nombre de red social inválido', [
        { campo: 'nombre', mensaje: 'Debe tener entre 1 y 80 caracteres' }
      ]);
    }
    this.#nombre = limpio;
  }

  get urlBase() {
    return this.#urlBase;
  }

  set urlBase(valor) {
    if (valor === null || valor === undefined || String(valor).trim() === '') {
      this.#urlBase = null;
      return;
    }
    const limpio = String(valor).trim();
    if (!/^https?:\/\//i.test(limpio) || limpio.length > 255) {
      throw new ValidationError('URL base inválida', [
        { campo: 'urlBase', mensaje: 'Debe empezar por http:// o https://' }
      ]);
    }
    this.#urlBase = limpio;
  }

  toJSON() {
    return {
      id: this.#id,
      nombre: this.#nombre,
      urlBase: this.#urlBase
    };
  }
}
