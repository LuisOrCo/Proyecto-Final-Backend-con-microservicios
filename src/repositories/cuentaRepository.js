import DatabaseConnection from '../config/database.js';
import { Cuenta } from '../models/Cuenta.js';
import { ConflictError } from '../utils/errors.js';

const mapRowToCuenta = (row) => {
  if (!row) return null;
  return new Cuenta({
    id: row.id,
    correo: row.correo,
    nombre: row.nombre,
    passwordHash: row.password_hash,
    verificada: row.verificada,
    creadoEn: row.creado_en,
    actualizadoEn: row.actualizado_en
  });
};

/**
 * Patrón Repository: aísla el acceso SQL a las tablas authentication.cuenta y authentication.oauth_identidad.
 */
export class CuentaRepository {
  #sql;

  constructor(sqlClient = DatabaseConnection.getInstance().getClient()) {
    this.#sql = sqlClient;
  }

  async findByEmail(correo) {
    const rows = await this.#sql`
      SELECT id, correo, nombre, password_hash, verificada, creado_en, actualizado_en
      FROM authentication.cuenta
      WHERE correo = ${correo}
      LIMIT 1
    `;
    return mapRowToCuenta(rows[0]);
  }

  async findById(id) {
    const rows = await this.#sql`
      SELECT id, correo, nombre, password_hash, verificada, creado_en, actualizado_en
      FROM authentication.cuenta
      WHERE id = ${id}
      LIMIT 1
    `;
    return mapRowToCuenta(rows[0]);
  }

  async create({ correo, nombre, passwordHash = null, verificada = false }) {
    try {
      const rows = await this.#sql`
        INSERT INTO authentication.cuenta (correo, nombre, password_hash, verificada)
        VALUES (${correo}, ${nombre}, ${passwordHash}, ${verificada})
        RETURNING id, correo, nombre, password_hash, verificada, creado_en, actualizado_en
      `;
      return mapRowToCuenta(rows[0]);
    } catch (error) {
      if (error?.code === '23505') {
        throw new ConflictError('El correo electrónico ya está registrado', [
          { campo: 'correo', mensaje: 'Ya existe una cuenta con este correo' }
        ]);
      }
      throw error;
    }
  }

  async markVerified(cuentaId) {
    const rows = await this.#sql`
      UPDATE authentication.cuenta
      SET verificada = TRUE,
          actualizado_en = NOW()
      WHERE id = ${cuentaId}
      RETURNING id, correo, nombre, password_hash, verificada, creado_en, actualizado_en
    `;
    return mapRowToCuenta(rows[0]);
  }

  /**
   * Si una cuenta no verificada se vincula por OAuth, anula la contraseña previa
   * para evitar apropiación de correo ajeno y la marca verificada.
   */
  async clearPasswordAndVerify(cuentaId) {
    const rows = await this.#sql`
      UPDATE authentication.cuenta
      SET password_hash = NULL,
          verificada = TRUE,
          actualizado_en = NOW()
      WHERE id = ${cuentaId}
      RETURNING id, correo, nombre, password_hash, verificada, creado_en, actualizado_en
    `;
    return mapRowToCuenta(rows[0]);
  }

  async upsertOAuthIdentity({ cuentaId, proveedor, proveedorUsuarioId }) {
    await this.#sql`
      INSERT INTO authentication.oauth_identidad (cuenta_id, proveedor, proveedor_usuario_id)
      VALUES (${cuentaId}, ${proveedor}, ${proveedorUsuarioId})
      ON CONFLICT (cuenta_id, proveedor)
      DO UPDATE SET proveedor_usuario_id = EXCLUDED.proveedor_usuario_id
    `;
  }

  async findOAuthProvidersByAccountId(cuentaId) {
    const rows = await this.#sql`
      SELECT proveedor, creado_en
      FROM authentication.oauth_identidad
      WHERE cuenta_id = ${cuentaId}
      ORDER BY proveedor ASC
    `;
    return rows.map((row) => row.proveedor);
  }
}
