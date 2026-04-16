import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

export const config = {
  db: {
    url: process.env.DB_URL || 'mongodb://localhost:27017/freshchat',
  },
  service: {
    port: parseInt(process.env.CLIENT_SERVICE_PORT || '4003', 10),
  },
} as const;
