import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().optional(),
  APP_URL: z.string().url().default('http://localhost:3000'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  ADMIN_USERNAME: z.string().min(3).optional(),
  ADMIN_PASSWORD: z.string().min(8).optional(),
  ADMIN_LOGIN_PATH: z.string().startsWith('/').default('/admin-secret-login'),
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET must be at least 32 characters'),
  SESSION_MAX_AGE: z.coerce.number().default(86400),
  UNLOCK_DURATION_SECONDS: z.coerce.number().default(30),
  RATE_LIMIT_LOGIN_MAX: z.coerce.number().default(5),
  RATE_LIMIT_LOGIN_WINDOW_MS: z.coerce.number().default(900000),
  RATE_LIMIT_UNLOCK_MAX: z.coerce.number().default(10),
  RATE_LIMIT_UNLOCK_WINDOW_MS: z.coerce.number().default(60000),
});

export type Env = z.infer<typeof envSchema>;

let cachedEnv: Env | null = null;

export function getEnv(): Env {
  if (cachedEnv) return cachedEnv;

  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    console.error('Invalid environment variables:', parsed.error.flatten().fieldErrors);
    throw new Error('Invalid environment variables. Check your .env file.');
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function getUnlockDuration(): number {
  return getEnv().UNLOCK_DURATION_SECONDS;
}

export function getAppUrl(): string {
  return getEnv().APP_URL.replace(/\/$/, '');
}

export function getAdminLoginPath(): string {
  return getEnv().ADMIN_LOGIN_PATH;
}
