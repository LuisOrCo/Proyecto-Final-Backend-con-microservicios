import DatabaseConnection from '../config/database.js';
import { Usuario } from '../models/Usuario.js';

const mapRowToUsuario = (row, telefonos = undefined, perfilesSociales = undefined) => {
  if (!row) return null;
  return new Usuario({
    id: row.id,
    nombres: row.nombres,
    apellidos: row.apellidos,
    fechaNacimiento: row.fecha_nacimiento,
    ciudad: row.ciudad,
    estado: row.estado,
    telefonos,
    perfilesSociales
  });
};

/**
 * Patrón Repository: encapsula consultas SQL sobre personal_management.usuario.
 */
export class UsuarioRepository {
  #sql;

  constructor(sqlClient = DatabaseConnection.getInstance().getClient()) {
    this.#sql = sqlClient;
  }

  async findAllActive() {
    const rows = await this.#sql`
      SELECT id, nombres, apellidos, TO_CHAR(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento, ciudad, estado
      FROM personal_management.usuario
      WHERE estado = 1
      ORDER BY id ASC
    `;
    return rows.map((row) => mapRowToUsuario(row));
  }

  async findByIdActive(id) {
    const rows = await this.#sql`
      SELECT id, nombres, apellidos, TO_CHAR(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento, ciudad, estado
      FROM personal_management.usuario
      WHERE id = ${id} AND estado = 1
      LIMIT 1
    `;
    return mapRowToUsuario(rows[0]);
  }

  async create({ nombres, apellidos, fechaNacimiento, ciudad }) {
    const rows = await this.#sql`
      INSERT INTO personal_management.usuario (nombres, apellidos, fecha_nacimiento, ciudad, estado)
      VALUES (${nombres}, ${apellidos}, ${fechaNacimiento}, ${ciudad}, 1)
      RETURNING id, nombres, apellidos, TO_CHAR(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento, ciudad, estado
    `;
    return mapRowToUsuario(rows[0]);
  }

  async update(id, { nombres, apellidos, fechaNacimiento, ciudad }) {
    const rows = await this.#sql`
      UPDATE personal_management.usuario
      SET nombres = ${nombres},
          apellidos = ${apellidos},
          fecha_nacimiento = ${fechaNacimiento},
          ciudad = ${ciudad},
          actualizado_en = NOW()
      WHERE id = ${id} AND estado = 1
      RETURNING id, nombres, apellidos, TO_CHAR(fecha_nacimiento, 'YYYY-MM-DD') AS fecha_nacimiento, ciudad, estado
    `;
    return mapRowToUsuario(rows[0]);
  }

  async softDelete(id) {
    const rows = await this.#sql`
      UPDATE personal_management.usuario
      SET estado = 0,
          actualizado_en = NOW()
      WHERE id = ${id} AND estado = 1
      RETURNING id
    `;
    return rows.length > 0;
  }
}
