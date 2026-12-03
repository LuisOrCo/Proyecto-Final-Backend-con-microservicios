import DatabaseConnection from '../config/database.js';
import { RedSocial } from '../models/RedSocial.js';
import { ConflictError } from '../utils/errors.js';

const mapRowToRedSocial = (row) => {
  if (!row) return null;
  return new RedSocial({
    id: row.id,
    nombre: row.nombre,
    urlBase: row.url_base
  });
};

/**
 * Patrón Repository: encapsula consultas SQL sobre personal_management.red_social.
 */
export class RedSocialRepository {
  #sql;

  constructor(sqlClient = DatabaseConnection.getInstance().getClient()) {
    this.#sql = sqlClient;
  }

  async findAll() {
    const rows = await this.#sql`
      SELECT id, nombre, url_base
      FROM personal_management.red_social
      ORDER BY id ASC
    `;
    return rows.map(mapRowToRedSocial);
  }

  async findById(id) {
    const rows = await this.#sql`
      SELECT id, nombre, url_base
      FROM personal_management.red_social
      WHERE id = ${id}
      LIMIT 1
    `;
    return mapRowToRedSocial(rows[0]);
  }

  async create({ nombre, urlBase }) {
    try {
      const rows = await this.#sql`
        INSERT INTO personal_management.red_social (nombre, url_base)
        VALUES (${nombre}, ${urlBase})
        RETURNING id, nombre, url_base
      `;
      return mapRowToRedSocial(rows[0]);
    } catch (error) {
      if (error?.code === '23505') {
        throw new ConflictError('Ya existe una red social con ese nombre', [
          { campo: 'nombre', mensaje: 'Nombre de red social duplicado' }
        ]);
      }
      throw error;
    }
  }

  async update(id, { nombre, urlBase }) {
    try {
      const rows = await this.#sql`
        UPDATE personal_management.red_social
        SET nombre = ${nombre},
            url_base = ${urlBase}
        WHERE id = ${id}
        RETURNING id, nombre, url_base
      `;
      return mapRowToRedSocial(rows[0]);
    } catch (error) {
      if (error?.code === '23505') {
        throw new ConflictError('Ya existe una red social con ese nombre', [
          { campo: 'nombre', mensaje: 'Nombre de red social duplicado' }
        ]);
      }
      throw error;
    }
  }

  async delete(id) {
    try {
      const rows = await this.#sql`
        DELETE FROM personal_management.red_social
        WHERE id = ${id}
        RETURNING id
      `;
      return rows.length > 0;
    } catch (error) {
      if (error?.code === '23503') {
        throw new ConflictError('No se puede eliminar la red social porque tiene perfiles asociados', [
          { campo: 'id', mensaje: 'Existen perfiles sociales vinculados a esta red' }
        ]);
      }
      throw error;
    }
  }
}
