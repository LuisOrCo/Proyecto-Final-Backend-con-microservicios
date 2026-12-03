import { BadGatewayError, ServiceUnavailableError, UnauthorizedError } from '../utils/errors.js';

/**
 * Cliente HTTP base sobre fetch nativo con tiempo de espera configurable.
 */
export class BaseHttpClient {
  #timeoutMs;

  constructor(timeoutMs = 25000) {
    this.#timeoutMs = timeoutMs;
  }

  async getJson(url, headers = {}) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.#timeoutMs);

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers,
        signal: controller.signal
      });

      if (response.status === 401) {
        throw new UnauthorizedError('El token fue rechazado por el servicio de gestión de personal');
      }

      if (!response.ok) {
        const status = response.status;
        if (status === 503 || status === 504) {
          throw new ServiceUnavailableError(
            `El servicio de gestión de personal respondió con estado ${status}`
          );
        }
        throw new BadGatewayError(
          `El servicio de gestión de personal respondió con estado ${status}`
        );
      }

      return await response.json();
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new ServiceUnavailableError(
          'Tiempo de espera agotado al consultar el servicio de gestión de personal'
        );
      }
      if (error.statusCode) {
        throw error;
      }
      throw new ServiceUnavailableError(
        'No fue posible conectar con el servicio de gestión de personal'
      );
    } finally {
      clearTimeout(timer);
    }
  }
}

/**
 * Patrón Decorator: añade medición de tiempos y reintentos automáticos
 * ante caídas transitorias o suspensión del servicio remoto (503 / red).
 */
export class HttpClientWithRetryDecorator {
  #client;
  #maxRetries;
  #delayMs;

  constructor(client, { maxRetries = 2, delayMs = 1000 } = {}) {
    this.#client = client;
    this.#maxRetries = maxRetries;
    this.#delayMs = delayMs;
  }

  async getJson(url, headers = {}) {
    let lastError = null;

    for (let attempt = 0; attempt <= this.#maxRetries; attempt += 1) {
      const startedAt = Date.now();
      try {
        const data = await this.#client.getJson(url, headers);
        const elapsed = Date.now() - startedAt;
        console.log(`[srv-reportes] GET ${url} completado en ${elapsed} ms (intento ${attempt + 1})`);
        return data;
      } catch (error) {
        lastError = error;
        const elapsed = Date.now() - startedAt;
        console.warn(
          `[srv-reportes] Fallo en GET ${url} (${elapsed} ms, intento ${attempt + 1}): ${error.message}`
        );

        const isRetryable = error instanceof ServiceUnavailableError;
        if (!isRetryable || attempt === this.#maxRetries) {
          throw error;
        }

        await new Promise((resolve) => setTimeout(resolve, this.#delayMs * (attempt + 1)));
      }
    }

    throw lastError;
  }
}
