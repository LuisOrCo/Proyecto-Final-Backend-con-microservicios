import { calculateAge, isFutureDate, parseValidDateString } from '../utils/dateUtils.js';
import { ValidationError } from '../utils/errors.js';

/**
 * Entidad de dominio Usuario (persona) con campos privados (#) y cálculo de edad.
 */
export class Usuario {
  #id;
  #nombres;
  #apellidos;
  #fechaNacimiento;
  #ciudad;
  #estado;
  #telefonos;
  #perfilesSociales;

  constructor({
    id = null,
    nombres,
    apellidos,
    fechaNacimiento,
    ciudad,
    estado = 1,
    telefonos = undefined,
    perfilesSociales = undefined
  }) {
    this.#id = id;
    this.nombres = nombres;
    this.apellidos = apellidos;
    this.fechaNacimiento = fechaNacimiento;
    this.ciudad = ciudad;
    this.#estado = Number(estado) === 0 ? 0 : 1;
    this.#telefonos = telefonos;
    this.#perfilesSociales = perfilesSociales;
  }

  get id() {
    return this.#id;
  }

  get nombres() {
    return this.#nombres;
  }

  set nombres(valor) {
    const limpio = typeof valor === 'string' ? valor.trim() : '';
    if (!limpio || limpio.length > 100) {
      throw new ValidationError('Nombres inválidos', [
        { campo: 'nombres', mensaje: 'Debe tener entre 1 y 100 caracteres' }
      ]);
    }
    this.#nombres = limpio;
  }

  get apellidos() {
    return this.#apellidos;
  }

  set apellidos(valor) {
    const limpio = typeof valor === 'string' ? valor.trim() : '';
    if (!limpio || limpio.length > 100) {
      throw new ValidationError('Apellidos inválidos', [
        { campo: 'apellidos', mensaje: 'Debe tener entre 1 y 100 caracteres' }
      ]);
    }
    this.#apellidos = limpio;
  }

  get fechaNacimiento() {
    return this.#fechaNacimiento;
  }

  set fechaNacimiento(valor) {
    const valid = parseValidDateString(valor);
    if (!valid || isFutureDate(valid)) {
      throw new ValidationError('Fecha de nacimiento inválida', [
        { campo: 'fechaNacimiento', mensaje: 'Debe ser una fecha válida y no futura' }
      ]);
    }
    this.#fechaNacimiento = valid;
  }

  get ciudad() {
    return this.#ciudad;
  }

  set ciudad(valor) {
    const limpio = typeof valor === 'string' ? valor.trim() : '';
    if (!limpio || limpio.length > 100) {
      throw new ValidationError('Ciudad inválida', [
        { campo: 'ciudad', mensaje: 'Debe tener entre 1 y 100 caracteres' }
      ]);
    }
    this.#ciudad = limpio;
  }

  get estado() {
    return this.#estado;
  }

  get edad() {
    return calculateAge(this.#fechaNacimiento);
  }

  toJSON() {
    const base = {
      id: this.#id,
      nombres: this.#nombres,
      apellidos: this.#apellidos,
      fechaNacimiento: this.#fechaNacimiento,
      edad: this.edad,
      ciudad: this.#ciudad,
      estado: this.#estado
    };

    if (this.#telefonos !== undefined) {
      base.telefonos = this.#telefonos;
    }
    if (this.#perfilesSociales !== undefined) {
      base.perfilesSociales = this.#perfilesSociales;
    }

    return base;
  }
}
