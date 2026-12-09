import 'dotenv/config'
import { z } from 'zod'

const booleanFromString = z
  .enum(['true', 'false', '1', '0'])
  .transform((value) => value === 'true' || value === '1')

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    HOST: z.string().default('0.0.0.0'),
    PORT: z.coerce.number().int().positive().default(3333),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

    DATABASE_URL: z.string().min(1),
    DATABASE_SSL: booleanFromString.default(false),
    RUN_MIGRATIONS: booleanFromString.default(true),

    JWT_SECRET: z.string().min(16),
    ACCESS_TOKEN_TTL: z.coerce.number().int().positive().default(900),
    REFRESH_TOKEN_TTL: z.coerce.number().int().positive().default(2_592_000),

    CORS_ORIGINS: z.string().default('http://localhost:5173'),
    COOKIE_SECURE: booleanFromString.default(false),
    COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
    COOKIE_DOMAIN: z.string().optional(),

    AI_SERVICE_URL: z.string().url().default('http://localhost:8000'),
    AI_INTERNAL_SECRET: z.string().min(8).default('dev-internal-secret'),
    AI_TIMEOUT_MS: z.coerce.number().int().positive().default(120_000),

    SUPABASE_URL: z.string().url().optional().or(z.literal('')),
    SUPABASE_SERVICE_ROLE_KEY: z.string().optional().or(z.literal('')),
    SUPABASE_BUCKET: z.string().default('resumes'),
    STORAGE_DIR: z.string().default('./.storage'),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV === 'production' && env.JWT_SECRET.length < 32) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_SECRET'],
        message: 'JWT_SECRET deve ter ao menos 32 caracteres em produção.',
      })
    }
    if (env.COOKIE_SAMESITE === 'none' && !env.COOKIE_SECURE) {
      ctx.addIssue({
        code: 'custom',
        path: ['COOKIE_SECURE'],
        message: 'COOKIE_SECURE deve ser true quando COOKIE_SAMESITE=none.',
      })
    }
  })

export type AppConfig = {
  nodeEnv: 'development' | 'test' | 'production'
  host: string
  port: number
  logLevel: string
  databaseUrl: string
  databaseSsl: boolean
  runMigrations: boolean
  jwtSecret: string
  accessTokenTtl: number
  refreshTokenTtl: number
  corsOrigins: string[]
  cookieSecure: boolean
  cookieSameSite: 'lax' | 'strict' | 'none'
  cookieDomain?: string
  aiServiceUrl: string
  aiInternalSecret: string
  aiTimeoutMs: number
  supabase?: { url: string; serviceRoleKey: string; bucket: string }
  storageDir: string
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.parse(env)
  const supabase =
    parsed.SUPABASE_URL && parsed.SUPABASE_SERVICE_ROLE_KEY
      ? {
          url: parsed.SUPABASE_URL,
          serviceRoleKey: parsed.SUPABASE_SERVICE_ROLE_KEY,
          bucket: parsed.SUPABASE_BUCKET,
        }
      : undefined

  return {
    nodeEnv: parsed.NODE_ENV,
    host: parsed.HOST,
    port: parsed.PORT,
    logLevel: parsed.LOG_LEVEL,
    databaseUrl: parsed.DATABASE_URL,
    databaseSsl: parsed.DATABASE_SSL,
    runMigrations: parsed.RUN_MIGRATIONS,
    jwtSecret: parsed.JWT_SECRET,
    accessTokenTtl: parsed.ACCESS_TOKEN_TTL,
    refreshTokenTtl: parsed.REFRESH_TOKEN_TTL,
    corsOrigins: parsed.CORS_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    cookieSecure: parsed.COOKIE_SECURE,
    cookieSameSite: parsed.COOKIE_SAMESITE,
    cookieDomain: parsed.COOKIE_DOMAIN || undefined,
    aiServiceUrl: parsed.AI_SERVICE_URL.replace(/\/$/, ''),
    aiInternalSecret: parsed.AI_INTERNAL_SECRET,
    aiTimeoutMs: parsed.AI_TIMEOUT_MS,
    supabase,
    storageDir: parsed.STORAGE_DIR,
  }
}
