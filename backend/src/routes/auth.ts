import type { FastifyInstance } from 'fastify'
import type { AppDeps } from '../deps.js'
import { clearAuthCookies, authGuard, REFRESH_COOKIE, requireUser } from '../lib/auth.js'
import { conflict, unauthorized } from '../lib/errors.js'
import { parseWith } from '../lib/http.js'
import { hashPassword, verifyPassword } from '../lib/password.js'
import {
  consumeRefreshToken,
  revokeRefreshToken,
} from '../lib/tokens.js'
import {
  createUser,
  findUserByEmail,
  findUserById,
} from '../repositories/users.js'
import { loginSchema, registerSchema } from '../schemas.js'
import { createSession } from '../services/session.js'

const AUTH_RATE_MAX = 20

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function registerAuthRoutes(app: FastifyInstance, deps: AppDeps): void {
  const guard = authGuard(deps.config)
  const authRateLimit = {
    rateLimit: {
      max: deps.config.nodeEnv === 'test' ? 10_000 : AUTH_RATE_MAX,
      timeWindow: '1 minute',
    },
  }

  app.post('/auth/register', { config: authRateLimit }, async (request, reply) => {
    const body = parseWith(registerSchema, request.body)
    const email = normalizeEmail(body.email)

    if (await findUserByEmail(deps.db, email)) {
      throw conflict('Já existe uma conta com este e-mail.', 'EMAIL_IN_USE')
    }

    const passwordHash = await hashPassword(body.password)
    let user
    try {
      user = await createUser(deps.db, { email, passwordHash, name: body.name })
    } catch (error) {
      if ((error as { code?: string }).code === '23505') {
        throw conflict('Já existe uma conta com este e-mail.', 'EMAIL_IN_USE')
      }
      throw error
    }

    const session = await createSession(deps, reply, user)
    return reply.status(201).send(session)
  })

  app.post('/auth/login', { config: authRateLimit }, async (request, reply) => {
    const body = parseWith(loginSchema, request.body)
    const email = normalizeEmail(body.email)
    const record = await findUserByEmail(deps.db, email)

    if (!record) throw unauthorized('E-mail ou senha inválidos.')
    const valid = await verifyPassword(body.password, record.password_hash)
    if (!valid) throw unauthorized('E-mail ou senha inválidos.')

    const user = await findUserById(deps.db, record.id)
    if (!user) throw unauthorized('E-mail ou senha inválidos.')

    const session = await createSession(deps, reply, user)
    return reply.send(session)
  })

  app.post('/auth/refresh', async (request, reply) => {
    const token = request.cookies[REFRESH_COOKIE]
    if (!token) throw unauthorized('Sessão expirada. Entre novamente.')

    const consumed = await consumeRefreshToken(deps.db, token)
    if (!consumed) {
      clearAuthCookies(reply, deps.config)
      throw unauthorized('Sessão expirada. Entre novamente.')
    }

    const user = await findUserById(deps.db, consumed.userId)
    if (!user) {
      clearAuthCookies(reply, deps.config)
      throw unauthorized('Sessão expirada. Entre novamente.')
    }

    const session = await createSession(deps, reply, user)
    return reply.send(session)
  })

  app.post('/auth/logout', async (request, reply) => {
    const token = request.cookies[REFRESH_COOKIE]
    if (token) await revokeRefreshToken(deps.db, token)
    clearAuthCookies(reply, deps.config)
    return reply.status(204).send()
  })

  app.get('/auth/me', { preHandler: guard }, async (request) => {
    const claims = requireUser(request)
    const user = await findUserById(deps.db, claims.sub)
    if (!user) throw unauthorized('Sessão expirada. Entre novamente.')
    return { user }
  })
}
