import postgres from 'postgres';
import { env } from './env.js';

/**
 * Patrón Singleton para gestionar una única instancia del pool de conexiones PostgreSQL.
 */
class DatabaseConnection {
  static #instance = null;
  #sql = null;

  constructor() {
    if (DatabaseConnection.#instance) {
      return DatabaseConnection.#instance;
    }

    if (!env.databaseUrl) {
      throw new Error('La variable de entorno DATABASE_URL es obligatoria');
    }

    this.#sql = postgres(env.databaseUrl, {
      ssl: env.dbSsl ? 'require' : false,
      prepare: env.dbPrepare,
      max: 10,
      idle_timeout: 20,
      connect_timeout: 15
    });

    DatabaseConnection.#instance = this;
  }

  static getInstance() {
    if (!DatabaseConnection.#instance) {
      DatabaseConnection.#instance = new DatabaseConnection();
    }
    return DatabaseConnection.#instance;
  }

  getClient() {
    return this.#sql;
  }
}

export default DatabaseConnection;
