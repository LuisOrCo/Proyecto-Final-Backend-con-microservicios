import { ValidationError } from './errors.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PASSWORD_UPPER_REGEX = /[A-Z]/;
const PASSWORD_LOWER_REGEX = /[a-z]/;
const PASSWORD_DIGIT_REGEX = /\d/;

export const normalizeEmail = (correo) => {
  if (typeof correo !== 'string') return '';
  return correo.trim().toLowerCase();
};

export const isValidEmail = (correo) => {
  const normalized = normalizeEmail(correo);
  return normalized.length > 0 && normalized.length <= 150 && EMAIL_REGEX.test(normalized);
};

export const validateRegistrationInput = (body = {}) => {
  const detalles = [];
  const correo = normalizeEmail(body.correo);
  const nombre = typeof body.nombre === 'string' ? body.nombre.trim() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!isValidEmail(correo)) {
    detalles.push({ campo: 'correo', mensaje: 'Debe proporcionar un correo electrónico válido' });
  }

  if (!nombre || nombre.length < 2 || nombre.length > 120) {
    detalles.push({
      campo: 'nombre',
      mensaje: 'El nombre es obligatorio y debe tener entre 2 y 120 caracteres'
    });
  }

  if (
    password.length < 8 ||
    !PASSWORD_UPPER_REGEX.test(password) ||
    !PASSWORD_LOWER_REGEX.test(password) ||
    !PASSWORD_DIGIT_REGEX.test(password)
  ) {
    detalles.push({
      campo: 'password',
      mensaje: 'La contraseña debe tener mínimo 8 caracteres, incluyendo mayúscula, minúscula y número'
    });
  }

  if (detalles.length > 0) {
    throw new ValidationError('Datos de registro inválidos', detalles);
  }

  return { correo, nombre, password };
};

export const validateLoginInput = (body = {}) => {
  const detalles = [];
  const correo = normalizeEmail(body.correo);
  const password = typeof body.password === 'string' ? body.password : '';

  if (!isValidEmail(correo)) {
    detalles.push({ campo: 'correo', mensaje: 'Debe proporcionar un correo electrónico válido' });
  }

  if (!password) {
    detalles.push({ campo: 'password', mensaje: 'La contraseña es obligatoria' });
  }

  if (detalles.length > 0) {
    throw new ValidationError('Datos de inicio de sesión inválidos', detalles);
  }

  return { correo, password };
};

export const validateVerificationInput = (body = {}) => {
  const detalles = [];
  const correo = normalizeEmail(body.correo);
  const codigo = typeof body.codigo === 'string'
    ? body.codigo.trim()
    : (typeof body.token === 'string' ? body.token.trim() : '');

  if (!isValidEmail(correo)) {
    detalles.push({ campo: 'correo', mensaje: 'Debe proporcionar un correo electrónico válido' });
  }

  if (!codigo) {
    detalles.push({ campo: 'codigo', mensaje: 'El código de verificación es obligatorio' });
  }

  if (detalles.length > 0) {
    throw new ValidationError('Datos de verificación inválidos', detalles);
  }

  return { correo, codigo };
};

export const validateEmailOnlyInput = (body = {}) => {
  const correo = normalizeEmail(body.correo);
  if (!isValidEmail(correo)) {
    throw new ValidationError('Correo electrónico inválido', [
      { campo: 'correo', mensaje: 'Debe proporcionar un correo electrónico válido' }
    ]);
  }
  return { correo };
};
