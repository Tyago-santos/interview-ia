import type { FastifyInstance } from 'fastify'
import type { AppDeps } from '../deps.js'
import { authGuard, clearAuthCookies, requireUser } from '../lib/auth.js'
import { badRequest, notFound, unauthorized } from '../lib/errors.js'
import { parseWith } from '../lib/http.js'
import { hashPassword, verifyPassword } from '../lib/password.js'
import { revokeAllRefreshTokens } from '../lib/tokens.js'
import { exportInterviews } from '../repositories/interviews.js'
import { listResumes, mapResume } from '../repositories/resumes.js'
import {
  deleteUser,
  findUserByEmail,
  findUserById,
  updateUser,
  updateUserPassword,
  type UserPatch,
} from '../repositories/users.js'
import { passwordChangeSchema, userPatchSchema } from '../schemas.js'
import { createSession } from '../services/session.js'

export function registerUserRoutes(app: FastifyInstance, deps: AppDeps): void {
  const guard = authGuard(deps.config)

  app.get('/users/me', { preHandler: guard }, async (request) => {
    const claims = requireUser(request)
    const user = await findUserById(deps.db, claims.sub)
    if (!user) throw unauthorized('Sessão expirada. Entre novamente.')
    return { user }
  })

  app.patch('/users/me', { preHandler: guard }, async (request) => {
    const claims = requireUser(request)
    const body = parseWith(userPatchSchema, request.body)
    const patch: UserPatch = {}

    if (body.name !== undefined) patch.name = body.name
    if (body.headline !== undefined) patch.headline = body.headline
    if (body.location !== undefined) patch.location = body.location
    if (body.bio !== undefined) patch.bio = body.bio
    if (body.phone !== undefined) patch.phone = body.phone || null
    if (body.linkedin !== undefined) patch.linkedin = body.linkedin || null
    if (body.github !== undefined) patch.github = body.github || null
    if (body.website !== undefined) patch.website = body.website || null
    if (body.skills !== undefined) patch.skills = body.skills

    const user = await updateUser(deps.db, claims.sub, patch)
    if (!user) throw notFound('Usuário não encontrado.')
    return { user }
  })

  app.post('/users/me/password', { preHandler: guard }, async (request, reply) => {
    const claims = requireUser(request)
    const body = parseWith(passwordChangeSchema, request.body)

    const record = await findUserByEmail(deps.db, claims.email)
    if (!record) throw unauthorized('Sessão expirada. Entre novamente.')

    const valid = await verifyPassword(body.currentPassword, record.password_hash)
    if (!valid) throw badRequest('A senha atual não confere.', [{ path: 'currentPassword', message: 'Senha incorreta.' }])

    if (body.currentPassword === body.newPassword) {
      throw badRequest('A nova senha deve ser diferente da atual.', [
        { path: 'newPassword', message: 'Escolha uma senha diferente.' },
      ])
    }

    const passwordHash = await hashPassword(body.newPassword)
    await updateUserPassword(deps.db, claims.sub, passwordHash)
    await revokeAllRefreshTokens(deps.db, claims.sub)

    const user = await findUserById(deps.db, claims.sub)
    if (!user) throw unauthorized('Sessão expirada. Entre novamente.')

    const session = await createSession(deps, reply, user)
    return reply.send(session)
  })

  app.get('/users/me/export', { preHandler: guard }, async (request, reply) => {
    const claims = requireUser(request)
    const user = await findUserById(deps.db, claims.sub)
    if (!user) throw unauthorized('Sessão expirada. Entre novamente.')

    const [resumes, interviews] = await Promise.all([
      listResumes(deps.db, claims.sub),
      exportInterviews(deps.db, claims.sub),
    ])

    reply.header('Content-Disposition', 'attachment; filename="interviewai-dados.json"')
    return {
      exportedAt: new Date().toISOString(),
      user,
      resumes: resumes.map(mapResume),
      interviews,
    }
  })

  app.delete('/users/me', { preHandler: guard }, async (request, reply) => {
    const claims = requireUser(request)
    const resumes = await listResumes(deps.db, claims.sub)
    await Promise.all(
      resumes.map((resume) => deps.storage.remove(resume.storage_path).catch(() => undefined)),
    )
    await deleteUser(deps.db, claims.sub)
    clearAuthCookies(reply, deps.config)
    return reply.status(204).send()
  })
}
