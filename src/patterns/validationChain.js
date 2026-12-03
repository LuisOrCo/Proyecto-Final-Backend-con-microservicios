import { ValidationError } from '../utils/errors.js';

/**
 * Patrón Chain of Responsibility: permite encadenar pasos de validación
 * acumulando errores por campo antes de ejecutar la lógica de negocio.
 */
export class ValidationHandler {
  #next = null;

  setNext(handler) {
    this.#next = handler;
    return handler;
  }

  handle(context, errors) {
    this.validate(context, errors);
    if (this.#next) {
      this.#next.handle(context, errors);
    }
  }

  validate() {
    throw new Error('Método validate() debe ser implementado');
  }
}

export class RuleValidationHandler extends ValidationHandler {
  #ruleFn;

  constructor(ruleFn) {
    super();
    this.#ruleFn = ruleFn;
  }

  validate(context, errors) {
    this.#ruleFn(context, errors);
  }
}

export const runValidationChain = (handlers, payload) => {
  if (!handlers || handlers.length === 0) return payload;
  for (let i = 0; i < handlers.length - 1; i += 1) {
    handlers[i].setNext(handlers[i + 1]);
  }
  const errors = [];
  const context = { input: payload, clean: {} };
  handlers[0].handle(context, errors);
  if (errors.length > 0) {
    throw new ValidationError('Datos de entrada inválidos', errors);
  }
  return context.clean;
};
