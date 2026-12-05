import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AuthEventBus } from '../patterns/authObserver.js';
import { AuthStrategyFactory } from '../patterns/authStrategyFactory.js';
import {
  generateNumericCode,
  generateRandomToken,
  hashPassword,
  hashToken
} from '../utils/crypto.js';
import {
  BadGatewayError,
  ConflictError,
  NotFoundError,
  UnauthorizedError,
  ValidationError
} from '../utils/errors.js';
import {
  validateEmailOnlyInput,
  validateLoginInput,
  validateRegistrationInput,
  validateVerificationInput
} from '../utils/validators.js';

const MAX_VERIFICATION_ATTEMPTS = 5;

const addMinutes = (minutes) => new Date(Date.now() + minutes * 60 * 1000);

const hashesEqual = (hexA, hexB) => {
  if (!hexA || !hexB || hexA.length !== hexB.length) return false;
  return crypto.timingSafeEqual(Buffer.from(hexA, 'hex'), Buffer.from(hexB, 'hex'));
};

export class AuthService {
  #cuentaRepository;
  #tokenRepository;
  #jwtService;
  #eventBus;
  #recentOAuthCallbacks = new Map();

  constructor({ cuentaRepository, tokenRepository, emailService, jwtService }) {
    this.#cuentaRepository = cuentaRepository;
    this.#tokenRepository = tokenRepository;
    this.#jwtService = jwtService;
    this.#eventBus = new AuthEventBus();

    const enviarCorreoObserver = async ({ cuenta, codigo, expiraMinutos }) => {
      return emailService.sendVerificationEmail({
        correo: cuenta.correo,
        nombre: cuenta.nombre,
        codigo,
        expiraMinutos
      });
    };

    this.#eventBus.subscribe('cuenta_registrada', enviarCorreoObserver);
    this.#eventBus.subscribe('verificacion_reenviada', enviarCorreoObserver);
  }

  async #generarYEnviarCodigo(cuenta, evento) {
    await this.#tokenRepository.invalidateVerificationCodes(cuenta.id);

    const codigoPlano = generateNumericCode(6);
    const codigoHash = hashToken(codigoPlano);
    const expiraMinutos = env.verificationCodeExpiresMinutes;
    const expiraEn = addMinutes(expiraMinutos);

    await this.#tokenRepository.createVerificationCode({
      cuentaId: cuenta.id,
      codigoHash,
      expiraEn,
      maxIntentos: MAX_VERIFICATION_ATTEMPTS
    });

    const resultados = await this.#eventBus.notify(evento, {
      cuenta,
      codigo: codigoPlano,
      expiraMinutos
    });

    const fallo = resultados.find((r) => !r.ok);
    if (fallo) {
      return {
        enviado: false,
        mensaje: 'No se pudo enviar el correo de verificación. Puedes solicitar un reenvío.'
      };
    }

    return {
      enviado: true,
      mensaje: 'Código de verificación enviado al correo registrado'
    };
  }

  async registrar(input) {
    const { correo, nombre, password } = validateRegistrationInput(input);

    const existente = await this.#cuentaRepository.findByEmail(correo);
    if (existente) {
      throw new ConflictError('El correo electrónico ya está registrado', [
        { campo: 'correo', mensaje: 'Ya existe una cuenta con este correo' }
      ]);
    }

    const passwordHash = await hashPassword(password);
    const cuenta = await this.#cuentaRepository.create({
      correo,
      nombre,
      passwordHash,
      verificada: false
    });

    const estadoCorreo = await this.#generarYEnviarCodigo(cuenta, 'cuenta_registrada');

    return {
      mensaje: estadoCorreo.enviado
        ? 'Cuenta registrada. Revisa tu correo para verificarla.'
        : 'Cuenta registrada, pero falló el envío del correo. Usa la opción de reenviar verificación.',
      envioCorreo: estadoCorreo,
      cuenta: cuenta.toJSON()
    };
  }

  async verificarCorreo(input) {
    const { correo, codigo } = validateVerificationInput(input);

    const cuenta = await this.#cuentaRepository.findByEmail(correo);
    if (!cuenta) {
      throw new ValidationError('Código de verificación inválido o expirado', [
        { campo: 'codigo', mensaje: 'No existe un código válido para este correo' }
      ]);
    }

    if (cuenta.verificada) {
      throw new ValidationError('La cuenta ya se encuentra verificada', [
        { campo: 'correo', mensaje: 'Esta cuenta ya fue verificada anteriormente' }
      ]);
    }

    const registro = await this.#tokenRepository.findLatestActiveVerificationCode(cuenta.id);
    if (!registro) {
      throw new ValidationError('No hay un código de verificación activo. Solicita uno nuevo.', [
        { campo: 'codigo', mensaje: 'Código no encontrado o ya utilizado' }
      ]);
    }

    const expirado = new Date(registro.expira_en).getTime() <= Date.now();
    if (expirado || registro.intentos >= registro.max_intentos) {
      await this.#tokenRepository.markVerificationCodeUsed(registro.id);
      throw new ValidationError('El código de verificación expiró o superó el límite de intentos.', [
        { campo: 'codigo', mensaje: 'Solicita un nuevo código de verificación' }
      ]);
    }

    const codigoHash = hashToken(codigo);
    if (!hashesEqual(codigoHash, registro.codigo_hash)) {
      const nuevosIntentos = registro.intentos + 1;
      const excedido = nuevosIntentos >= registro.max_intentos;
      await this.#tokenRepository.incrementVerificationAttempts(registro.id, excedido);
      const restantes = Math.max(registro.max_intentos - nuevosIntentos, 0);
      throw new ValidationError(
        excedido
          ? 'Código inválido. Se superó el máximo de intentos; solicita un nuevo código.'
          : `Código de verificación inválido. Intentos restantes: ${restantes}`,
        [{ campo: 'codigo', mensaje: 'Código incorrecto' }]
      );
    }

    await this.#tokenRepository.markVerificationCodeUsed(registro.id);
    const cuentaVerificada = await this.#cuentaRepository.markVerified(cuenta.id);

    return {
      mensaje: 'Cuenta verificada correctamente',
      cuenta: cuentaVerificada.toJSON()
    };
  }

  async reenviarVerificacion(input) {
    const { correo } = validateEmailOnlyInput(input);

    const cuenta = await this.#cuentaRepository.findByEmail(correo);
    if (!cuenta) {
      throw new NotFoundError('No existe una cuenta registrada con ese correo');
    }

    if (cuenta.verificada) {
      throw new ValidationError('La cuenta ya está verificada', [
        { campo: 'correo', mensaje: 'No es necesario reenviar el código de verificación' }
      ]);
    }

    const estadoCorreo = await this.#generarYEnviarCodigo(cuenta, 'verificacion_reenviada');
    if (!estadoCorreo.enviado) {
      throw new BadGatewayError(estadoCorreo.mensaje);
    }

    return {
      mensaje: 'Se envió un nuevo código de verificación a tu correo',
      expiraEnMinutos: env.verificationCodeExpiresMinutes
    };
  }

  async loginCorreo(input) {
    const { correo, password } = validateLoginInput(input);
    const estrategia = AuthStrategyFactory.crear('correo', {
      cuentaRepository: this.#cuentaRepository
    });

    const cuenta = await estrategia.authenticate({ correo, password });
    const token = this.#jwtService.signAccountToken(cuenta);

    return {
      token,
      tipo: 'Bearer',
      expiraEn: env.jwtExpiresIn,
      cuenta: cuenta.toJSON()
    };
  }

  async iniciarOAuth(proveedor) {
    const estrategia = AuthStrategyFactory.crear(proveedor);
    const state = generateRandomToken(24);
    const expiraEn = addMinutes(env.oauthStateExpiresMinutes);

    await this.#tokenRepository.createOAuthState({
      state,
      proveedor,
      expiraEn
    });

    return estrategia.getAuthorizationUrl(state);
  }

  async procesarCallbackOAuth(proveedor, query = {}) {
    if (query.error) {
      throw new ValidationError('El usuario canceló o denegó el inicio de sesión', [
        { campo: 'oauth', mensaje: String(query.error_description || query.error) }
      ]);
    }

    const state = typeof query.state === 'string' ? query.state.trim() : '';
    const code = typeof query.code === 'string' ? query.code.trim() : '';

    if (!state || !code) {
      throw new ValidationError('Parámetros de retorno OAuth incompletos', [
        { campo: 'oauth', mensaje: 'Faltan los parámetros state o code' }
      ]);
    }

    const now = Date.now();
    for (const [k, entry] of this.#recentOAuthCallbacks.entries()) {
      if (entry.expiresAt <= now) {
        this.#recentOAuthCallbacks.delete(k);
      }
    }

    // Deduplica peticiones repetidas del navegador/prefech con el mismo state y code
    const callbackKey = hashToken(`${proveedor}:${state}:${code}`);
    const existing = this.#recentOAuthCallbacks.get(callbackKey);
    if (existing && existing.expiresAt > now) {
      return existing.promise;
    }

    const promise = this.#ejecutarCallbackOAuth(proveedor, { state, code }).catch((err) => {
      this.#recentOAuthCallbacks.delete(callbackKey);
      throw err;
    });

    this.#recentOAuthCallbacks.set(callbackKey, {
      promise,
      expiresAt: now + 60 * 1000
    });

    return promise;
  }

  async #ejecutarCallbackOAuth(proveedor, { state, code }) {
    const stateValido = await this.#tokenRepository.consumeOAuthState({ state, proveedor });
    if (!stateValido) {
      throw new UnauthorizedError('El parámetro state OAuth es inválido o expiró');
    }

    const estrategia = AuthStrategyFactory.crear(proveedor);
    const perfilOAuth = await estrategia.authenticate({ code });

    let cuenta = await this.#cuentaRepository.findByEmail(perfilOAuth.correo);

    if (!cuenta) {
      cuenta = await this.#cuentaRepository.create({
        correo: perfilOAuth.correo,
        nombre: perfilOAuth.nombre,
        passwordHash: null,
        verificada: true
      });
    } else if (!cuenta.verificada) {
      cuenta = await this.#cuentaRepository.clearPasswordAndVerify(cuenta.id);
    }

    await this.#cuentaRepository.upsertOAuthIdentity({
      cuentaId: cuenta.id,
      proveedor: perfilOAuth.proveedor,
      proveedorUsuarioId: perfilOAuth.proveedorUsuarioId
    });

    const codigoOAuth = generateRandomToken(24);
    await this.#tokenRepository.createOAuthCode({
      codigoHash: hashToken(codigoOAuth),
      cuentaId: cuenta.id,
      expiraEn: addMinutes(env.oauthCodeExpiresMinutes)
    });

    const separador = env.appRedirectUrl.includes('?') ? '&' : '?';
    return `${env.appRedirectUrl}${separador}codigo=${encodeURIComponent(codigoOAuth)}`;
  }

  async intercambiarCodigoOAuth(body = {}) {
    const codigo = typeof body.codigo === 'string' ? body.codigo.trim() : '';
    if (!codigo) {
      throw new ValidationError('El código OAuth es obligatorio', [
        { campo: 'codigo', mensaje: 'Debe enviar el código recibido tras la redirección OAuth' }
      ]);
    }

    const registro = await this.#tokenRepository.consumeOAuthCode(hashToken(codigo));
    if (!registro) {
      throw new UnauthorizedError('Código OAuth inválido, ya utilizado o expirado');
    }

    const cuenta = await this.#cuentaRepository.findById(registro.cuenta_id);
    if (!cuenta) {
      throw new UnauthorizedError('La cuenta asociada ya no existe');
    }

    const token = this.#jwtService.signAccountToken(cuenta);

    return {
      token,
      tipo: 'Bearer',
      expiraEn: env.jwtExpiresIn,
      cuenta: cuenta.toJSON()
    };
  }

  async obtenerPerfil(cuentaId) {
    const cuenta = await this.#cuentaRepository.findById(cuentaId);
    if (!cuenta) {
      throw new NotFoundError('Cuenta no encontrada');
    }

    const proveedoresOAuth = await this.#cuentaRepository.findOAuthProvidersByAccountId(cuenta.id);

    return {
      ...cuenta.toJSON(),
      proveedoresVinculados: proveedoresOAuth
    };
  }
}
