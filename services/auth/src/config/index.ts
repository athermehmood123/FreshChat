import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

export const config = {
  db: {
    url: process.env.DB_URL || 'mongodb://localhost:27017/freshchat',
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'fc-access-secret-dev-only',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'fc-refresh-secret-dev-only',
    accessExpiresIn: '15m',
    refreshExpiresInMs: 7 * 24 * 60 * 60 * 1000, // 7 days
  },
  service: {
    port: parseInt(process.env.AUTH_SERVICE_PORT || '4001', 10),
  },
  seed: {
    adminUsername: process.env.SEED_ADMIN_USERNAME || 'admin',
    adminPassword: process.env.SEED_ADMIN_PASSWORD || 'Admin@1234',
  },
} as const;
