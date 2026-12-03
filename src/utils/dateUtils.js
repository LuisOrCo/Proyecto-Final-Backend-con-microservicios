import { ValidationError } from './errors.js';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const parseValidDateString = (valor) => {
  if (valor instanceof Date && !Number.isNaN(valor.getTime())) {
    return valor.toISOString().slice(0, 10);
  }

  if (typeof valor !== 'string') return null;
  const trimmed = valor.trim().slice(0, 10);
  if (!DATE_REGEX.test(trimmed)) return null;

  const [yearStr, monthStr, dayStr] = trimmed.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }

  return trimmed;
};

export const isFutureDate = (dateStr) => {
  const todayStr = new Date().toISOString().slice(0, 10);
  return dateStr > todayStr;
};

export const calculateAge = (dateStr) => {
  const valid = parseValidDateString(dateStr);
  if (!valid) {
    throw new ValidationError('Fecha de nacimiento inválida', [
      { campo: 'fechaNacimiento', mensaje: 'Debe usar el formato válido AAAA-MM-DD' }
    ]);
  }
  if (isFutureDate(valid)) {
    throw new ValidationError('Fecha de nacimiento inválida', [
      { campo: 'fechaNacimiento', mensaje: 'La fecha de nacimiento no puede ser futura' }
    ]);
  }

  const [year, month, day] = valid.split('-').map(Number);
  const now = new Date();
  let age = now.getUTCFullYear() - year;
  const currentMonth = now.getUTCMonth() + 1;
  const currentDay = now.getUTCDate();

  if (currentMonth < month || (currentMonth === month && currentDay < day)) {
    age -= 1;
  }

  return Math.max(age, 0);
};
