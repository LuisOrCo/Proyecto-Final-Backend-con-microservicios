import DatabaseConnection from '../config/database.js';

/**
 * Patrón Repository: gestiona códigos de verificación, estados OAuth y códigos temporales OAuth.
 */
export class TokenRepository {
  #sql;

  constructor(sqlClient = DatabaseConnection.getInstance().getClient()) {
    this.#sql = sqlClient;
  }

  async invalidateVerificationCodes(cuentaId) {
    await this.#sql`
      UPDATE authentication.codigo_verificacion
      SET usado = TRUE
      WHERE cuenta_id = ${cuentaId} AND usado = FALSE
    `;
  }

  async createVerificationCode({ cuentaId, codigoHash, expiraEn, maxIntentos = 5 }) {
    const rows = await this.#sql`
      INSERT INTO authentication.codigo_verificacion (cuenta_id, codigo_hash, expira_en, max_intentos)
      VALUES (${cuentaId}, ${codigoHash}, ${expiraEn}, ${maxIntentos})
      RETURNING id, cuenta_id, expira_en, intentos, max_intentos, usado
    `;
    return rows[0];
  }

  async findLatestActiveVerificationCode(cuentaId) {
    const rows = await this.#sql`
      SELECT id, cuenta_id, codigo_hash, intentos, max_intentos, expira_en, usado
      FROM authentication.codigo_verificacion
      WHERE cuenta_id = ${cuentaId}
        AND usado = FALSE
      ORDER BY creado_en DESC
      LIMIT 1
    `;
    return rows[0] || null;
  }

  async incrementVerificationAttempts(codeId, invalidate = false) {
    await this.#sql`
      UPDATE authentication.codigo_verificacion
      SET intentos = intentos + 1,
          usado = CASE WHEN ${invalidate} THEN TRUE ELSE usado END
      WHERE id = ${codeId}
    `;
  }

  async markVerificationCodeUsed(codeId) {
    await this.#sql`
      UPDATE authentication.codigo_verificacion
      SET usado = TRUE
      WHERE id = ${codeId}
    `;
  }

  async createOAuthState({ state, proveedor, expiraEn }) {
    await this.#sql`
      INSERT INTO authentication.oauth_state (state, proveedor, expira_en)
      VALUES (${state}, ${proveedor}, ${expiraEn})
    `;
  }

  async consumeOAuthState({ state, proveedor }) {
    const rows = await this.#sql`
      DELETE FROM authentication.oauth_state
      WHERE state = ${state}
        AND proveedor = ${proveedor}
        AND expira_en > NOW()
      RETURNING state, proveedor
    `;
    return rows[0] || null;
  }

  async createOAuthCode({ codigoHash, cuentaId, expiraEn }) {
    await this.#sql`
      INSERT INTO authentication.oauth_codigo (codigo_hash, cuenta_id, expira_en)
      VALUES (${codigoHash}, ${cuentaId}, ${expiraEn})
    `;
  }

  async consumeOAuthCode(codigoHash) {
    const rows = await this.#sql`
      UPDATE authentication.oauth_codigo
      SET usado = TRUE
      WHERE codigo_hash = ${codigoHash}
        AND usado = FALSE
        AND expira_en > NOW()
      RETURNING id, cuenta_id
    `;
    return rows[0] || null;
  }
}
