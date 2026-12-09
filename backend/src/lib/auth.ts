import type { FastifyReply, FastifyRequest, preHandlerAsyncHookHandler } from 'fastify'
import type { AppConfig } from '../config.js'
import { unauthorized } from './errors.js'
import { verifyAccessToken, type AccessClaims } from './tokens.js'

export const ACCESS_COOKIE = 'ia_access'
export const REFRESH_COOKIE = 'ia_refresh'

export function authGuard(config: AppConfig): preHandlerAsyncHookHandler {
  return async (request: FastifyRequest) => {
    const header = request.headers.authorization
    const bearer = header?.startsWith('Bearer ') ? header.slice(7) : undefined
    const token = bearer ?? request.cookies[ACCESS_COOKIE]
    if (!token) throw unauthorized()

    try {
      request.authUser = await verifyAccessToken(token, config.jwtSecret)
    } catch {
      throw unauthorized('Sessão expirada. Entre novamente.')
    }
  }
}

export function requireUser(request: FastifyRequest): AccessClaims {
  if (!request.authUser) throw unauthorized()
  return request.authUser
}

export function setAuthCookies(
  reply: FastifyReply,
  config: AppConfig,
  data: { accessToken: string; refreshToken: string; refreshExpiresAt: Date },
): void {
  const base = {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    domain: config.cookieDomain,
  }

  reply.setCookie(ACCESS_COOKIE, data.accessToken, {
    ...base,
    path: '/',
    maxAge: config.accessTokenTtl,
  })
  reply.setCookie(REFRESH_COOKIE, data.refreshToken, {
    ...base,
    path: '/auth',
    expires: data.refreshExpiresAt,
  })
}

export function clearAuthCookies(reply: FastifyReply, config: AppConfig): void {
  const base = {
    secure: config.cookieSecure,
    sameSite: config.cookieSameSite,
    domain: config.cookieDomain,
  }
  reply.clearCookie(ACCESS_COOKIE, { ...base, path: '/' })
  reply.clearCookie(REFRESH_COOKIE, { ...base, path: '/auth' })
}
