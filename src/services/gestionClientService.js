import { env } from '../config/env.js';
import { BaseHttpClient, HttpClientWithRetryDecorator } from '../patterns/httpClientDecorator.js';
import { BadGatewayError } from '../utils/errors.js';

export class GestionClientService {
  #httpClient;
  #baseUrl;

  constructor({
    baseUrl = env.gestionServiceUrl,
    httpClient = new HttpClientWithRetryDecorator(new BaseHttpClient(env.requestTimeoutMs), {
      maxRetries: env.httpRetryCount,
      delayMs: env.httpRetryDelayMs
    })
  } = {}) {
    this.#baseUrl = baseUrl.replace(/\/+$/, '');
    this.#httpClient = httpClient;
  }

  async obtenerPersonasCompletas(authorizationHeader) {
    const endpoint = `${this.#baseUrl}/api/usuarios/completo`;
    const data = await this.#httpClient.getJson(endpoint, {
      Authorization: authorizationHeader,
      Accept: 'application/json'
    });

    if (!data || !Array.isArray(data.usuarios)) {
      throw new BadGatewayError('Respuesta inesperada del servicio de gestión de personal');
    }

    return data.usuarios;
  }
}
