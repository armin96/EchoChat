import crypto from 'node:crypto';

let jwtSecret = process.env.JWT_SECRET || '';
if (!jwtSecret) {
  if (process.env.NODE_ENV === 'production') {
    console.error('FATAL: JWT_SECRET environment variable is missing in production.');
    process.exit(1);
  }
  jwtSecret = crypto.randomBytes(64).toString('hex');
}

export const ENV = {
  PORT: Number(process.env.PORT) || 3000,
  JWT_SECRET: jwtSecret,
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/echochat',
  NODE_ENV: process.env.NODE_ENV || 'development',
};
