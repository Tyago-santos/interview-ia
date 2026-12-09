import type { FastifyInstance } from 'fastify'
import type { AppDeps } from '../deps.js'
import { authGuard, requireUser } from '../lib/auth.js'
import { countResumes } from '../repositories/resumes.js'
import {
  dashboardStats,
  evolution,
  findInProgressInterview,
  latestStudyPlan,
  recentInterviews,
} from '../repositories/interviews.js'

export function registerDashboardRoutes(app: FastifyInstance, deps: AppDeps): void {
  const guard = authGuard(deps.config)

  app.get('/dashboard/summary', { preHandler: guard }, async (request) => {
    const claims = requireUser(request)

    const [stats, resumeCount, points, recent, inProgress, studyPlan] = await Promise.all([
      dashboardStats(deps.db, claims.sub),
      countResumes(deps.db, claims.sub),
      evolution(deps.db, claims.sub),
      recentInterviews(deps.db, claims.sub),
      findInProgressInterview(deps.db, claims.sub),
      latestStudyPlan(deps.db, claims.sub),
    ])

    return {
      stats,
      resumeCount,
      evolution: points,
      recent,
      inProgress,
      studyPlan,
    }
  })
}
