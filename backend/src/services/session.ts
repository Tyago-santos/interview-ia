import type { FastifyReply } from 'fastify'
import type { AppDeps } from '../deps.js'
import { setAuthCookies } from '../lib/auth.js'
import { issueRefreshToken, signAccessToken } from '../lib/tokens.js'
import type { User } from '../types.js'

export async function createSession(
  deps: AppDeps,
  reply: FastifyReply,
  user: User,
): Promise<{ user: User; accessToken: string }> {
  const accessToken = await signAccessToken({ sub: user.id, email: user.email }, deps.config.jwtSecret, deps.config.accessTokenTtl)
  const refresh = await issueRefreshToken(deps.db, user.id, deps.config.refreshTokenTtl)
  setAuthCookies(reply, deps.config, {
    accessToken,
    refreshToken: refresh.token,
    refreshExpiresAt: refresh.expiresAt,
  })
  return { user, accessToken }
}
