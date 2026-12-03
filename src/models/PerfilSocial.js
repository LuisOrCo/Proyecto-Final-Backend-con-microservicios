import { ValidationError } from '../utils/errors.js';

export class PerfilSocial {
  #redSocialId;
  #usuarioId;
  #urlPerfil;
  #nombreRed;

  constructor({ redSocialId, usuarioId, urlPerfil, nombreRed = undefined }) {
    this.redSocialId = redSocialId;
    this.usuarioId = usuarioId;
    this.urlPerfil = urlPerfil;
    this.#nombreRed = nombreRed;
  }

  get redSocialId() {
    return this.#redSocialId;
  }

  set redSocialId(valor) {
    const num = Number(valor);
    if (!Number.isInteger(num) || num <= 0) {
      throw new ValidationError('redSocialId inválido', [
        { campo: 'redSocialId', mensaje: 'Debe ser un entero positivo' }
      ]);
    }
    this.#redSocialId = num;
  }

  get usuarioId() {
    return this.#usuarioId;
  }

  set usuarioId(valor) {
    const num = Number(valor);
    if (!Number.isInteger(num) || num <= 0) {
      throw new ValidationError('usuarioId inválido', [
        { campo: 'usuarioId', mensaje: 'Debe ser un entero positivo' }
      ]);
    }
    this.#usuarioId = num;
  }

  get urlPerfil() {
    return this.#urlPerfil;
  }

  set urlPerfil(valor) {
    const limpio = typeof valor === 'string' ? valor.trim() : '';
    if (!/^https?:\/\//i.test(limpio) || limpio.length > 255) {
      throw new ValidationError('URL de perfil inválida', [
        { campo: 'urlPerfil', mensaje: 'Debe empezar por http:// o https://' }
      ]);
    }
    this.#urlPerfil = limpio;
  }

  toJSON() {
    const obj = {
      redSocialId: this.#redSocialId,
      usuarioId: this.#usuarioId,
      urlPerfil: this.#urlPerfil
    };
    if (this.#nombreRed !== undefined) {
      obj.nombreRed = this.#nombreRed;
    }
    return obj;
  }
}
