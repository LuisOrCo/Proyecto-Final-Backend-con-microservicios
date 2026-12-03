import { ValidationError } from '../utils/errors.js';
import { TIPOS_TELEFONO_PERMITIDOS } from '../utils/validators.js';

export class Telefono {
  #id;
  #usuarioId;
  #numero;
  #tipo;
  #activo;

  constructor({ id = null, usuarioId, numero, tipo, activo = true }) {
    this.#id = id;
    this.usuarioId = usuarioId;
    this.numero = numero;
    this.tipo = tipo;
    this.#activo = Boolean(activo);
  }

  get id() {
    return this.#id;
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

  get numero() {
    return this.#numero;
  }

  set numero(valor) {
    const limpio = typeof valor === 'string' ? valor.trim() : '';
    if (!/^\+?\d{7,15}$/.test(limpio)) {
      throw new ValidationError('Número de teléfono inválido', [
        { campo: 'numero', mensaje: 'Debe tener entre 7 y 15 dígitos (admite + inicial)' }
      ]);
    }
    this.#numero = limpio;
  }

  get tipo() {
    return this.#tipo;
  }

  set tipo(valor) {
    const limpio = typeof valor === 'string' ? valor.trim() : '';
    if (!TIPOS_TELEFONO_PERMITIDOS.includes(limpio)) {
      throw new ValidationError('Tipo de teléfono inválido', [
        { campo: 'tipo', mensaje: `Permitidos: ${TIPOS_TELEFONO_PERMITIDOS.join(', ')}` }
      ]);
    }
    this.#tipo = limpio;
  }

  get activo() {
    return this.#activo;
  }

  toJSON() {
    return {
      id: this.#id,
      usuarioId: this.#usuarioId,
      numero: this.#numero,
      tipo: this.#tipo,
      activo: this.#activo
    };
  }
}
