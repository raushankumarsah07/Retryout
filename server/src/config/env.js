import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const optionalString = z
  .string()
  .optional()
  .transform((v) => (v ?? '').trim());

const schema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5050),

  MONGODB_URI: z.string().trim().min(1).default('mongodb://127.0.0.1:27017/retryout'),
  MONGODB_URI_TEST: z.string().trim().min(1).default('mongodb://127.0.0.1:27017/retryout_test'),

  JWT_SECRET: z
    .string({ error: 'JWT_SECRET is missing. Copy server/.env.example to server/.env and set it.' })
    .min(32, 'JWT_SECRET must be at least 32 characters long.'),
  JWT_EXPIRES_IN: z.string().default('7d'),

  // Comma-separated list of allowed browser origins (your React app).
  CLIENT_URL: z.string().default('http://localhost:5173'),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  COOKIE_SECURE: z.enum(['auto', 'true', 'false']).default('auto'),
  TRUST_PROXY: z.preprocess((v) => (v === '' || v == null ? undefined : v), z.coerce.number().int().min(0).optional()),
  APP_TIMEZONE: z.string().default('Asia/Kolkata'),

  GOOGLE_CLIENT_ID: optionalString,

  JUDGE_PROVIDER: z.enum(['judge0-ce', 'judge0-rapidapi', 'judge0-custom']).default('judge0-ce'),
  JUDGE0_URL: z.string().default('https://ce.judge0.com'),
  JUDGE0_RAPIDAPI_KEY: optionalString,
  JUDGE0_RAPIDAPI_HOST: z.string().default('judge0-ce.p.rapidapi.com'),
  JUDGE0_AUTH_TOKEN: optionalString,
  JUDGE0_LANG_CPP: z.coerce.number().int().default(105),
  JUDGE0_LANG_JAVA: z.coerce.number().int().default(91),
  JUDGE0_LANG_PYTHON: z.coerce.number().int().default(109),
  JUDGE0_LANG_JAVASCRIPT: z.coerce.number().int().default(102),

  AI_PROVIDER: z.enum(['auto', 'anthropic', 'gemini', 'offline']).default('auto'),
  ANTHROPIC_API_KEY: optionalString,
  ANTHROPIC_MODEL: z.string().default('claude-haiku-4-5'),
  GEMINI_API_KEY: optionalString,
  GEMINI_MODEL: z.string().default('gemini-2.5-flash'),

  RATE_LIMIT_RUN_PER_MIN: z.coerce.number().int().positive().default(12),
  RATE_LIMIT_SUBMIT_PER_MIN: z.coerce.number().int().positive().default(8),
  RATE_LIMIT_CHAT_PER_10_MIN: z.coerce.number().int().positive().default(20),
  RATE_LIMIT_AUTH_PER_15_MIN: z.coerce.number().int().positive().default(30),

  ADMIN_NAME: z.string().default('Retryout Admin'),
  ADMIN_EMAIL: z.string().email().default('admin@retryout.dev'),
  ADMIN_PASSWORD: z.string().min(8).default('Admin@12345'),
  DEMO_EMAIL: z.string().email().default('demo@retryout.dev'),
  DEMO_PASSWORD: z.string().min(8).default('Demo@12345'),
  // Show a "Use demo account" button on the login page (auto = only outside production).
  SHOW_DEMO_LOGIN: z.enum(['auto', 'true', 'false']).default('auto'),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
  console.error(`\n[Retryout] Invalid environment configuration:\n${details}\n`);
  process.exit(1);
}

const raw = parsed.data;
const isProd = raw.NODE_ENV === 'production';

export const env = {
  ...raw,
  isProd,
  isTest: raw.NODE_ENV === 'test',
  clientOrigins: raw.CLIENT_URL.split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean),
  cookieSecure:
    raw.COOKIE_SECURE === 'auto' ? isProd || raw.COOKIE_SAMESITE === 'none' : raw.COOKIE_SECURE === 'true',
  trustProxy: raw.TRUST_PROXY ?? (isProd ? 1 : 0),
  showDemoLogin: raw.SHOW_DEMO_LOGIN === 'auto' ? !isProd : raw.SHOW_DEMO_LOGIN === 'true',
};
