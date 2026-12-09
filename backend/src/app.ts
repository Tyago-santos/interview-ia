import cookie from '@fastify/cookie'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import multipart from '@fastify/multipart'
import rateLimit from '@fastify/rate-limit'
import Fastify, { type FastifyInstance } from 'fastify'
import { ZodError } from 'zod'
import type { AppDeps } from './deps.js'
import { AppError, forbidden } from './lib/errors.js'
import { registerAuthRoutes } from './routes/auth.js'
import { registerDashboardRoutes } from './routes/dashboard.js'
import { registerHealthRoutes } from './routes/health.js'
import { registerInterviewRoutes } from './routes/interviews.js'
import { registerResumeRoutes } from './routes/resumes.js'
import { registerUserRoutes } from './routes/users.js'

const MAX_PDF_SIZE = 10 * 1024 * 1024

export function buildApp(deps: AppDeps): FastifyInstance {
  const logger =
    deps.config.nodeEnv === 'test'
      ? false
      : deps.config.nodeEnv === 'development'
        ? {
            level: deps.config.logLevel,
            transport: {
              target: 'pino-pretty',
              options: { colorize: true, translateTime: 'HH:MM:ss', ignore: 'pid,hostname' },
            },
          }
        : { level: deps.config.logLevel }

  const app = Fastify({
    logger,
    trustProxy: true,
    bodyLimit: 1024 * 1024,
    requestTimeout: 130_000,
  })

  app.register(cookie)
  app.register(helmet, {
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
  app.register(cors, {
    origin: deps.config.corsOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['Content-Disposition'],
    maxAge: 600,
  })
  app.register(rateLimit, {
    global: true,
    max: 300,
    timeWindow: '1 minute',
  })
  app.register(multipart, {
    limits: {
      fileSize: MAX_PDF_SIZE,
      files: 1,
      fields: 10,
      parts: 12,
    },
  })

  app.addHook('onRequest', async (request) => {
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(request.method)) return
    const origin = request.headers.origin
    if (origin && !deps.config.corsOrigins.includes(origin)) {
      throw forbidden('Origem da requisição não permitida.')
    }
  })

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: { code: error.code, message: error.message, details: error.details },
      })
    }

    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Dados inválidos.',
          details: error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
        },
      })
    }

    const httpError = error as Error & { statusCode?: number; code?: string }
    const code = httpError.code
    if (code?.includes('FILE_TOO_LARGE')) {
      return reply.status(413).send({
        error: { code: 'FILE_TOO_LARGE', message: 'O arquivo excede o limite de 10 MB.' },
      })
    }

    if (httpError.statusCode && httpError.statusCode >= 400 && httpError.statusCode < 500) {
      return reply.status(httpError.statusCode).send({
        error: { code: code ?? 'BAD_REQUEST', message: httpError.message },
      })
    }

    request.log.error({ err: error }, 'erro não tratado')
    return reply.status(500).send({
      error: { code: 'INTERNAL_ERROR', message: 'Erro interno. Tente novamente em instantes.' },
    })
  })

  app.setNotFoundHandler((_request, reply) => {
    return reply.status(404).send({
      error: { code: 'NOT_FOUND', message: 'Recurso não encontrado.' },
    })
  })

  app.get('/', async () => ({
    name: 'InterviewAI API',
    version: '1.0.0',
    status: 'ok',
    health: '/health',
  }))

  registerHealthRoutes(app, deps)
  registerAuthRoutes(app, deps)
  registerUserRoutes(app, deps)
  registerResumeRoutes(app, deps)
  registerInterviewRoutes(app, deps)
  registerDashboardRoutes(app, deps)

  return app
}
