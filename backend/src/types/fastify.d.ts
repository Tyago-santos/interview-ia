import type { AccessClaims } from '../../lib/tokens.js'

declare module 'fastify' {
  interface FastifyRequest {
    authUser?: AccessClaims
  }
}
