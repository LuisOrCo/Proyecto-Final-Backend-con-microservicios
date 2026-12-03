import { RuleValidationHandler, runValidationChain } from '../patterns/validationChain.js';
import { isFutureDate, parseValidDateString } from './dateUtils.js';
import { ValidationError } from './errors.js';

export const TIPOS_TELEFONO_PERMITIDOS = ['Celular', 'Fijo', 'Trabajo', 'Otro'];
const PHONE_REGEX = /^\+?\d{7,15}$/;
const HTTP_URL_REGEX = /^https?:\/\/[^\s/$.?#].[^\s]*$/i;

export const parsePositiveId = (value, campo = 'id') => {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new ValidationError(`El identificador ${campo} debe ser un entero positivo`, [
      { campo, mensaje: 'Debe ser un número entero positivo' }
    ]);
  }
  return num;
};

const validateRequiredText = (raw, campo, maxLen, label) => {
  const clean = typeof raw === 'string' ? raw.trim() : '';
  if (!clean) {
    return { ok: false, error: { campo, mensaje: `${label} es obligatorio` } };
  }
  if (clean.length > maxLen) {
    return {
      ok: false,
      error: { campo, mensaje: `${label} no puede superar los ${maxLen} caracteres` }
    };
  }
  return { ok: true, value: clean };
};

export const validateUsuarioInput = (body = {}) => {
  return runValidationChain(
    [
      new RuleValidationHandler(({ input, clean }, errors) => {
        const res = validateRequiredText(input.nombres, 'nombres', 100, 'El campo nombres');
        if (!res.ok) errors.push(res.error);
        else clean.nombres = res.value;
      }),
      new RuleValidationHandler(({ input, clean }, errors) => {
        const res = validateRequiredText(input.apellidos, 'apellidos', 100, 'El campo apellidos');
        if (!res.ok) errors.push(res.error);
        else clean.apellidos = res.value;
      }),
      new RuleValidationHandler(({ input, clean }, errors) => {
        const rawFecha = input.fechaNacimiento ?? input.fecha_nacimiento;
        const parsed = parseValidDateString(rawFecha);
        if (!parsed) {
          errors.push({
            campo: 'fechaNacimiento',
            mensaje: 'Debe proporcionar una fecha real en formato AAAA-MM-DD'
          });
          return;
        }
        if (isFutureDate(parsed)) {
          errors.push({
            campo: 'fechaNacimiento',
            mensaje: 'La fecha de nacimiento no puede ser futura'
          });
          return;
        }
        clean.fechaNacimiento = parsed;
      }),
      new RuleValidationHandler(({ input, clean }, errors) => {
        const res = validateRequiredText(input.ciudad, 'ciudad', 100, 'La ciudad');
        if (!res.ok) errors.push(res.error);
        else clean.ciudad = res.value;
      })
    ],
    body
  );
};

export const validateTelefonoInput = (body = {}, { requireUsuarioId = true } = {}) => {
  return runValidationChain(
    [
      new RuleValidationHandler(({ input, clean }, errors) => {
        if (!requireUsuarioId) return;
        const rawUserId = input.usuarioId ?? input.usuario_id;
        const num = Number(rawUserId);
        if (!Number.isInteger(num) || num <= 0) {
          errors.push({
            campo: 'usuarioId',
            mensaje: 'usuarioId debe ser un entero positivo'
          });
        } else {
          clean.usuarioId = num;
        }
      }),
      new RuleValidationHandler(({ input, clean }, errors) => {
        const numero = typeof input.numero === 'string' ? input.numero.trim() : '';
        if (!PHONE_REGEX.test(numero)) {
          errors.push({
            campo: 'numero',
            mensaje: 'El teléfono debe tener entre 7 y 15 dígitos (admite + inicial)'
          });
        } else {
          clean.numero = numero;
        }
      }),
      new RuleValidationHandler(({ input, clean }, errors) => {
        const tipo = typeof input.tipo === 'string' ? input.tipo.trim() : '';
        if (!TIPOS_TELEFONO_PERMITIDOS.includes(tipo)) {
          errors.push({
            campo: 'tipo',
            mensaje: `El tipo debe ser uno de: ${TIPOS_TELEFONO_PERMITIDOS.join(', ')}`
          });
        } else {
          clean.tipo = tipo;
        }
      }),
      new RuleValidationHandler(({ input, clean }, errors) => {
        if (input.activo === undefined) {
          clean.activo = true;
          return;
        }
        if (typeof input.activo !== 'boolean') {
          errors.push({ campo: 'activo', mensaje: 'El campo activo debe ser booleano' });
          return;
        }
        clean.activo = input.activo;
      })
    ],
    body
  );
};

export const validateRedSocialInput = (body = {}) => {
  return runValidationChain(
    [
      new RuleValidationHandler(({ input, clean }, errors) => {
        const res = validateRequiredText(input.nombre, 'nombre', 80, 'El nombre de la red social');
        if (!res.ok) errors.push(res.error);
        else clean.nombre = res.value;
      }),
      new RuleValidationHandler(({ input, clean }, errors) => {
        const rawUrl = input.urlBase ?? input.url_base;
        if (rawUrl === undefined || rawUrl === null || String(rawUrl).trim() === '') {
          clean.urlBase = null;
          return;
        }
        const url = String(rawUrl).trim();
        if (!HTTP_URL_REGEX.test(url) || url.length > 255) {
          errors.push({
            campo: 'urlBase',
            mensaje: 'La URL base debe empezar por http:// o https:// y no superar 255 caracteres'
          });
        } else {
          clean.urlBase = url;
        }
      })
    ],
    body
  );
};

export const validatePerfilSocialInput = (body = {}, { requireKeys = true } = {}) => {
  return runValidationChain(
    [
      new RuleValidationHandler(({ input, clean }, errors) => {
        if (!requireKeys) return;
        const rawRedId = input.redSocialId ?? input.red_social_id;
        const redId = Number(rawRedId);
        if (!Number.isInteger(redId) || redId <= 0) {
          errors.push({ campo: 'redSocialId', mensaje: 'redSocialId debe ser un entero positivo' });
        } else {
          clean.redSocialId = redId;
        }
      }),
      new RuleValidationHandler(({ input, clean }, errors) => {
        if (!requireKeys) return;
        const rawUserId = input.usuarioId ?? input.usuario_id;
        const userId = Number(rawUserId);
        if (!Number.isInteger(userId) || userId <= 0) {
          errors.push({ campo: 'usuarioId', mensaje: 'usuarioId debe ser un entero positivo' });
        } else {
          clean.usuarioId = userId;
        }
      }),
      new RuleValidationHandler(({ input, clean }, errors) => {
        const rawUrl = input.urlPerfil ?? input.url_perfil;
        const url = typeof rawUrl === 'string' ? rawUrl.trim() : '';
        if (!HTTP_URL_REGEX.test(url) || url.length > 255) {
          errors.push({
            campo: 'urlPerfil',
            mensaje: 'La dirección del perfil debe empezar por http:// o https:// y no superar 255 caracteres'
          });
        } else {
          clean.urlPerfil = url;
        }
      })
    ],
    body
  );
};
