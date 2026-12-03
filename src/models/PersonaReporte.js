/**
 * Modelo encapsulado (#) para representar una persona y sus datos en el reporte PDF.
 */
export class PersonaReporte {
  #id;
  #nombreCompleto;
  #fechaNacimiento;
  #edad;
  #ciudad;
  #telefonos;
  #perfilesSociales;

  constructor(data = {}) {
    this.#id = data.id ?? null;
    const nombres = typeof data.nombres === 'string' ? data.nombres.trim() : '';
    const apellidos = typeof data.apellidos === 'string' ? data.apellidos.trim() : '';
    this.#nombreCompleto = `${nombres} ${apellidos}`.trim() || 'Sin nombre';
    this.#fechaNacimiento = data.fechaNacimiento || 'No registrada';
    this.#edad = Number.isFinite(Number(data.edad)) ? Number(data.edad) : 0;
    this.#ciudad = typeof data.ciudad === 'string' && data.ciudad.trim() ? data.ciudad.trim() : 'No registrada';
    this.#telefonos = Array.isArray(data.telefonos) ? data.telefonos : [];
    this.#perfilesSociales = Array.isArray(data.perfilesSociales) ? data.perfilesSociales : [];
  }

  get id() {
    return this.#id;
  }

  get nombreCompleto() {
    return this.#nombreCompleto;
  }

  get fechaNacimiento() {
    return this.#fechaNacimiento;
  }

  get edad() {
    return this.#edad;
  }

  get ciudad() {
    return this.#ciudad;
  }

  get telefonos() {
    return [...this.#telefonos];
  }

  get perfilesSociales() {
    return [...this.#perfilesSociales];
  }
}
