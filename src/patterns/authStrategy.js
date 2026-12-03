import { env } from '../config/env.js';
import { verifyPassword } from '../utils/crypto.js';
import {
  BadGatewayError,
  ForbiddenError,
  UnauthorizedError,
  ValidationError
} from '../utils/errors.js';
import { isValidEmail, normalizeEmail } from '../utils/validators.js';

/**
 * Patrón Strategy: interfaz base para métodos de autenticación.
 */
export class AuthStrategy {
  async authenticate() {
    throw new Error('Método authenticate() debe ser implementado por la estrategia concreta');
  }
}

/**
 * Estrategia de ingreso con correo electrónico y contraseña verificada.
 */
export class EmailAuthStrategy extends AuthStrategy {
  #cuentaRepository;

  constructor({ cuentaRepository }) {
    super();
    this.#cuentaRepository = cuentaRepository;
  }

  async authenticate({ correo, password }) {
    const cuenta = await this.#cuentaRepository.findByEmail(correo);
    const passwordValida = cuenta?.passwordHash
      ? await verifyPassword(password, cuenta.passwordHash)
      : false;

    if (!cuenta || !passwordValida) {
      throw new UnauthorizedError('Credenciales inválidas');
    }

    if (!cuenta.verificada) {
      throw new ForbiddenError('Cuenta pendiente de verificación. Revisa tu correo electrónico.');
    }

    return cuenta;
  }
}

/**
 * Estrategia OAuth 2.0 (Authorization Code) para Google.
 */
export class GoogleAuthStrategy extends AuthStrategy {
  getAuthorizationUrl(state) {
    if (!env.google.clientId || !env.google.redirectUri) {
      throw new BadGatewayError('Configuración de Google OAuth incompleta en el servidor');
    }

    const params = new URLSearchParams({
      client_id: env.google.clientId,
      redirect_uri: env.google.redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account'
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  async authenticate({ code }) {
    if (!env.google.clientId || !env.google.clientSecret || !env.google.redirectUri) {
      throw new BadGatewayError('Configuración de Google OAuth incompleta en el servidor');
    }

    try {
      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: env.google.clientId,
          client_secret: env.google.clientSecret,
          redirect_uri: env.google.redirectUri,
          grant_type: 'authorization_code'
        })
      });

      const tokenData = await tokenResponse.json();
      if (!tokenResponse.ok || !tokenData.access_token) {
        throw new BadGatewayError('Google rechazó el intercambio del código de autorización');
      }

      const profileResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` }
      });

      const profile = await profileResponse.json();
      if (!profileResponse.ok || !profile.sub) {
        throw new BadGatewayError('No se pudo obtener el perfil del usuario en Google');
      }

      const correo = normalizeEmail(profile.email);
      if (!isValidEmail(correo)) {
        throw new ValidationError('Google no entregó un correo electrónico válido', [
          { campo: 'correo', mensaje: 'El proveedor OAuth no proporcionó un correo electrónico' }
        ]);
      }

      return {
        proveedor: 'google',
        proveedorUsuarioId: String(profile.sub),
        correo,
        nombre: (profile.name || correo.split('@')[0]).trim().slice(0, 120)
      };
    } catch (error) {
      if (error.statusCode) throw error;
      throw new BadGatewayError('Error de comunicación con Google OAuth');
    }
  }
}

/**
 * Estrategia OAuth 2.0 (Authorization Code) para Facebook.
 */
export class FacebookAuthStrategy extends AuthStrategy {
  getAuthorizationUrl(state) {
    if (!env.facebook.clientId || !env.facebook.redirectUri) {
      throw new BadGatewayError('Configuración de Facebook OAuth incompleta en el servidor');
    }

    const params = new URLSearchParams({
      client_id: env.facebook.clientId,
      redirect_uri: env.facebook.redirectUri,
      response_type: 'code',
      scope: 'email,public_profile',
      state
    });

    return `https://www.facebook.com/v19.0/dialog/oauth?${params.toString()}`;
  }

  async authenticate({ code }) {
    if (!env.facebook.clientId || !env.facebook.clientSecret || !env.facebook.redirectUri) {
      throw new BadGatewayError('Configuración de Facebook OAuth incompleta en el servidor');
    }

    try {
      const tokenParams = new URLSearchParams({
        client_id: env.facebook.clientId,
        client_secret: env.facebook.clientSecret,
        redirect_uri: env.facebook.redirectUri,
        code
      });

      const tokenResponse = await fetch(
        `https://graph.facebook.com/v19.0/oauth/access_token?${tokenParams.toString()}`
      );
      const tokenData = await tokenResponse.json();

      if (!tokenResponse.ok || !tokenData.access_token) {
        throw new BadGatewayError('Facebook rechazó el intercambio del código de autorización');
      }

      const profileParams = new URLSearchParams({
        fields: 'id,name,email',
        access_token: tokenData.access_token
      });

      const profileResponse = await fetch(
        `https://graph.facebook.com/me?${profileParams.toString()}`
      );
      const profile = await profileResponse.json();

      if (!profileResponse.ok || !profile.id) {
        throw new BadGatewayError('No se pudo obtener el perfil del usuario en Facebook');
      }

      const correo = normalizeEmail(profile.email);
      if (!isValidEmail(correo)) {
        throw new ValidationError(
          'Facebook no entregó un correo electrónico. Asegúrate de autorizar el permiso de correo.',
          [{ campo: 'correo', mensaje: 'El proveedor no devolvió un correo electrónico' }]
        );
      }

      return {
        proveedor: 'facebook',
        proveedorUsuarioId: String(profile.id),
        correo,
        nombre: (profile.name || correo.split('@')[0]).trim().slice(0, 120)
      };
    } catch (error) {
      if (error.statusCode) throw error;
      throw new BadGatewayError('Error de comunicación con Facebook OAuth');
    }
  }
}
