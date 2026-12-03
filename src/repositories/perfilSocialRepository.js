import DatabaseConnection from '../config/database.js';
import { PerfilSocial } from '../models/PerfilSocial.js';
import { ConflictError, ValidationError } from '../utils/errors.js';

const mapRowToPerfil = (row) => {
  if (!row) return null;
  return new PerfilSocial({
    redSocialId: row.red_social_id,
    usuarioId: row.usuario_id,
    urlPerfil: row.url_perfil,
    nombreRed: row.nombre_red
  });
};

/**
 * Patrón Repository: encapsula consultas SQL sobre personal_management.perfil_social.
 */
export class PerfilSocialRepository {
  #sql;

  constructor(sqlClient = DatabaseConnection.getInstance().getClient()) {
    this.#sql = sqlClient;
  }

  async findAll() {
    const rows = await this.#sql`
      SELECT ps.red_social_id, ps.usuario_id, ps.url_perfil, rs.nombre AS nombre_red
      FROM personal_management.perfil_social ps
      INNER JOIN personal_management.red_social rs ON rs.id = ps.red_social_id
      INNER JOIN personal_management.usuario u ON u.id = ps.usuario_id
      WHERE u.estado = 1
      ORDER BY ps.usuario_id ASC, ps.red_social_id ASC
    `;
    return rows.map(mapRowToPerfil);
  }

  async findByUsuarioId(usuarioId) {
    const rows = await this.#sql`
      SELECT ps.red_social_id, ps.usuario_id, ps.url_perfil, rs.nombre AS nombre_red
      FROM personal_management.perfil_social ps
      INNER JOIN personal_management.red_social rs ON rs.id = ps.red_social_id
      WHERE ps.usuario_id = ${usuarioId}
      ORDER BY ps.red_social_id ASC
    `;
    return rows.map(mapRowToPerfil);
  }

  async findByKeys(redSocialId, usuarioId) {
    const rows = await this.#sql`
      SELECT ps.red_social_id, ps.usuario_id, ps.url_perfil, rs.nombre AS nombre_red
      FROM personal_management.perfil_social ps
      INNER JOIN personal_management.red_social rs ON rs.id = ps.red_social_id
      WHERE ps.red_social_id = ${redSocialId} AND ps.usuario_id = ${usuarioId}
      LIMIT 1
    `;
    return mapRowToPerfil(rows[0]);
  }

  async create({ redSocialId, usuarioId, urlPerfil }) {
    try {
      await this.#sql`
        INSERT INTO personal_management.perfil_social (red_social_id, usuario_id, url_perfil)
        VALUES (${redSocialId}, ${usuarioId}, ${urlPerfil})
      `;
      return this.findByKeys(redSocialId, usuarioId);
    } catch (error) {
      if (error?.code === '23505') {
        throw new ConflictError('La persona ya tiene un perfil registrado en esta red social', [
          { campo: 'redSocialId', mensaje: 'Perfil duplicado para la misma persona y red social' }
        ]);
      }
      if (error?.code === '23503') {
        throw new ValidationError('La persona o la red social referenciada no existe', [
          { campo: 'referencia', mensaje: 'Verifica usuarioId y redSocialId' }
        ]);
      }
      throw error;
    }
  }

  async update(redSocialId, usuarioId, { urlPerfil }) {
    const rows = await this.#sql`
      UPDATE personal_management.perfil_social
      SET url_perfil = ${urlPerfil}
      WHERE red_social_id = ${redSocialId} AND usuario_id = ${usuarioId}
      RETURNING red_social_id, usuario_id
    `;
    if (rows.length === 0) return null;
    return this.findByKeys(redSocialId, usuarioId);
  }

  async delete(redSocialId, usuarioId) {
    const rows = await this.#sql`
      DELETE FROM personal_management.perfil_social
      WHERE red_social_id = ${redSocialId} AND usuario_id = ${usuarioId}
      RETURNING red_social_id
    `;
    return rows.length > 0;
  }
}
