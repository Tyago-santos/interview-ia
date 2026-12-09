import type { FastifyInstance } from 'fastify'
import type { AppDeps } from '../deps.js'

export function registerHealthRoutes(app: FastifyInstance, deps: AppDeps): void {
  app.get('/health', async () => ({
    status: 'ok',
    service: 'interviewai-api',
    timestamp: new Date().toISOString(),
    uptime: Math.round(process.uptime()),
  }))

  app.get('/ready', async (_request, reply) => {
    try {
      await deps.db.query('select 1')
      return { status: 'ready', database: 'up' }
    } catch {
      return reply.status(503).send({ status: 'unavailable', database: 'down' })
    }
  })
}
