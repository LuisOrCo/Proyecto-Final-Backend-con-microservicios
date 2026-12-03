import DatabaseConnection from '../config/database.js';
import { Telefono } from '../models/Telefono.js';
import { ValidationError } from '../utils/errors.js';

const mapRowToTelefono = (row) => {
  if (!row) return null;
  return new Telefono({
    id: row.id,
    usuarioId: row.usuario_id,
    numero: row.numero,
    tipo: row.tipo,
    activo: row.activo
  });
};

/**
 * Patrón Repository: encapsula consultas SQL sobre personal_management.telefono.
 */
export class TelefonoRepository {
  #sql;

  constructor(sqlClient = DatabaseConnection.getInstance().getClient()) {
    this.#sql = sqlClient;
  }

  async findAll() {
    const rows = await this.#sql`
      SELECT t.id, t.usuario_id, t.numero, t.tipo, t.activo
      FROM personal_management.telefono t
      INNER JOIN personal_management.usuario u ON u.id = t.usuario_id
      WHERE u.estado = 1
      ORDER BY t.id ASC
    `;
    return rows.map(mapRowToTelefono);
  }

  async findByUsuarioId(usuarioId) {
    const rows = await this.#sql`
      SELECT id, usuario_id, numero, tipo, activo
      FROM personal_management.telefono
      WHERE usuario_id = ${usuarioId}
      ORDER BY id ASC
    `;
    return rows.map(mapRowToTelefono);
  }

  async findById(id) {
    const rows = await this.#sql`
      SELECT id, usuario_id, numero, tipo, activo
      FROM personal_management.telefono
      WHERE id = ${id}
      LIMIT 1
    `;
    return mapRowToTelefono(rows[0]);
  }

  async create({ usuarioId, numero, tipo, activo }) {
    try {
      const rows = await this.#sql`
        INSERT INTO personal_management.telefono (usuario_id, numero, tipo, activo)
        VALUES (${usuarioId}, ${numero}, ${tipo}, ${activo})
        RETURNING id, usuario_id, numero, tipo, activo
      `;
      return mapRowToTelefono(rows[0]);
    } catch (error) {
      if (error?.code === '23503') {
        throw new ValidationError('La persona referenciada no existe', [
          { campo: 'usuarioId', mensaje: 'No existe un usuario con ese id' }
        ]);
      }
      throw error;
    }
  }

  async update(id, { numero, tipo, activo }) {
    const rows = await this.#sql`
      UPDATE personal_management.telefono
      SET numero = ${numero},
          tipo = ${tipo},
          activo = ${activo}
      WHERE id = ${id}
      RETURNING id, usuario_id, numero, tipo, activo
    `;
    return mapRowToTelefono(rows[0]);
  }

  async delete(id) {
    const rows = await this.#sql`
      DELETE FROM personal_management.telefono
      WHERE id = ${id}
      RETURNING id
    `;
    return rows.length > 0;
  }
}
