import dotenv from 'dotenv';

dotenv.config();

const parseNumber = (value, fallback) => {
  const num = Number(value);
  return Number.isFinite(num) && num > 0 ? num : fallback;
};

export const env = {
  port: parseNumber(process.env.PORT || process.env.SERVER_PORT, 3001),
  corsOrigin: process.env.CORS_ORIGIN || '*',
  databaseUrl: process.env.DATABASE_URL || '',
  dbSsl: process.env.DB_SSL !== 'false',
  dbPrepare: process.env.DB_PREPARE !== 'false',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '24h',
  appRedirectUrl: process.env.APP_REDIRECT_URL || '/api/auth/oauth/resultado',
  verificationCodeExpiresMinutes: Math.min(
    parseNumber(process.env.VERIFICATION_CODE_EXPIRES_MINUTES, 15),
    15
  ),
  oauthCodeExpiresMinutes: Math.min(
    parseNumber(process.env.OAUTH_CODE_EXPIRES_MINUTES, 5),
    5
  ),
  oauthStateExpiresMinutes: parseNumber(process.env.OAUTH_STATE_EXPIRES_MINUTES, 10),
  emailjs: {
    serviceId: process.env.EMAILJS_SERVICE_ID || '',
    templateId: process.env.EMAILJS_TEMPLATE_ID || '',
    publicKey: process.env.EMAILJS_PUBLIC_KEY || '',
    privateKey: process.env.EMAILJS_PRIVATE_KEY || ''
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    redirectUri: process.env.GOOGLE_REDIRECT_URI || ''
  },
  facebook: {
    clientId: process.env.FACEBOOK_CLIENT_ID || '',
    clientSecret: process.env.FACEBOOK_CLIENT_SECRET || '',
    redirectUri: process.env.FACEBOOK_REDIRECT_URI || ''
  }
};
