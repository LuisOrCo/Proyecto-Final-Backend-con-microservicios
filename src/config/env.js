import dotenv from 'dotenv';

dotenv.config();

const parseNumber = (value, fallback) => {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? num : fallback;
};

export const env = {
  port: parseNumber(process.env.PORT || process.env.SERVER_PORT, 3000),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  databaseUrl: process.env.DATABASE_URL || '',
  dbSsl: process.env.DB_SSL !== 'false',
  dbPrepare: process.env.DB_PREPARE !== 'false',
  jwtSecret: process.env.JWT_SECRET || ''
};
