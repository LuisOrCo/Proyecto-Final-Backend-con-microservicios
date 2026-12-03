import dotenv from 'dotenv';

dotenv.config();

const parseNumber = (value, fallback) => {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : fallback;
};

export const env = {
  port: parseNumber(process.env.PORT || process.env.SERVER_PORT, 3002) || 3002,
  corsOrigin: process.env.CORS_ORIGIN || '*',
  jwtSecret: process.env.JWT_SECRET || '',
  gestionServiceUrl: (process.env.GESTION_SERVICE_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  requestTimeoutMs: parseNumber(process.env.REQUEST_TIMEOUT_MS, 25000) || 25000,
  httpRetryCount: parseNumber(process.env.HTTP_RETRY_COUNT, 2),
  httpRetryDelayMs: parseNumber(process.env.HTTP_RETRY_DELAY_MS, 1000)
};
