/**
 * Patrón Observer: bus de eventos propio para desacoplar acciones posteriores
 * al registro o reenvío de verificación (envío de correo vía EmailJS y bitácora).
 */
export class AuthEventBus {
  #listeners = new Map();

  subscribe(evento, listener) {
    if (typeof listener !== 'function') {
      throw new TypeError('El listener del observador debe ser una función');
    }
    if (!this.#listeners.has(evento)) {
      this.#listeners.set(evento, []);
    }
    this.#listeners.get(evento).push(listener);
    return () => {
      const actual = this.#listeners.get(evento) || [];
      this.#listeners.set(
        evento,
        actual.filter((fn) => fn !== listener)
      );
    };
  }

  async notify(evento, payload) {
    const handlers = this.#listeners.get(evento) || [];
    const results = await Promise.allSettled(handlers.map((fn) => fn(payload)));
    return results.map((res) =>
      res.status === 'fulfilled'
        ? { ok: true, value: res.value }
        : { ok: false, error: res.reason }
    );
  }
}
