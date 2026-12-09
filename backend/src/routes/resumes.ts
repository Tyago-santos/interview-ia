import { randomUUID } from 'node:crypto'
import { basename } from 'node:path'
import type { FastifyInstance } from 'fastify'
import type { AppDeps } from '../deps.js'
import { authGuard, requireUser } from '../lib/auth.js'
import { badRequest, conflict, notFound, serviceUnavailable } from '../lib/errors.js'
import { parseWith } from '../lib/http.js'
import {
  countResumes,
  createResume,
  deleteResume,
  findResume,
  listResumes,
  mapResume,
  setPrimaryResume,
  updateResumeAnalysis,
} from '../repositories/resumes.js'
import { idParamsSchema, resumePatchSchema, resumeUploadQuerySchema } from '../schemas.js'

const MAX_SIZE = 10 * 1024 * 1024

function isPdf(buffer: Buffer): boolean {
  return buffer.subarray(0, 5).toString('latin1') === '%PDF-'
}

export function registerResumeRoutes(app: FastifyInstance, deps: AppDeps): void {
  const guard = authGuard(deps.config)

  app.post('/resumes', { preHandler: guard }, async (request, reply) => {
    const claims = requireUser(request)
    const query = parseWith(resumeUploadQuerySchema, request.query)

    let file
    try {
      file = await request.file()
    } catch (error) {
      if ((error as { code?: string }).code?.includes('FILE_TOO_LARGE')) {
        throw badRequest('O arquivo excede o limite de 10 MB.', [
          { path: 'file', message: 'Tamanho máximo: 10 MB.' },
        ])
      }
      throw error
    }

    if (!file) throw badRequest('Envie um currículo em PDF.', [{ path: 'file', message: 'Arquivo obrigatório.' }])

    let buffer: Buffer
    try {
      buffer = await file.toBuffer()
    } catch (error) {
      if ((error as { code?: string }).code?.includes('FILE_TOO_LARGE')) {
        throw badRequest('O arquivo excede o limite de 10 MB.', [
          { path: 'file', message: 'Tamanho máximo: 10 MB.' },
        ])
      }
      throw error
    }

    if (buffer.length === 0) throw badRequest('O arquivo enviado está vazio.')
    if (buffer.length > MAX_SIZE) throw badRequest('O arquivo excede o limite de 10 MB.')
    if (!isPdf(buffer)) {
      throw badRequest('Formato inválido. Envie um arquivo PDF.', [
        { path: 'file', message: 'O conteúdo do arquivo não é um PDF válido.' },
      ])
    }

    const filename = basename(file.filename || 'curriculo.pdf').slice(0, 200)
    const existingCount = await countResumes(deps.db, claims.sub)
    const requestedPrimary = query.isPrimary === 'true'
    const storagePath = `${claims.sub}/${randomUUID()}.pdf`

    try {
      await deps.storage.put(storagePath, buffer, 'application/pdf')
    } catch (error) {
      request.log.error({ err: error }, 'falha ao armazenar currículo')
      throw serviceUnavailable('Não foi possível armazenar o arquivo. Tente novamente.', 'STORAGE_UNAVAILABLE')
    }

    const row = await createResume(deps.db, {
      userId: claims.sub,
      filename,
      sizeKb: Math.max(1, Math.ceil(buffer.length / 1024)),
      storagePath,
      status: 'processing',
      isPrimary: existingCount === 0,
    })

    if (requestedPrimary && existingCount > 0) {
      await setPrimaryResume(deps.db, claims.sub, row.id)
    }

    try {
      const analysis = await deps.ai.analyzeResume({ buffer, filename, userId: claims.sub })
      const updated = await updateResumeAnalysis(deps.db, row.id, { analysis })
      return reply.status(201).send({ resume: mapResume(updated ?? row) })
    } catch (error) {
      request.log.error({ err: error, resumeId: row.id }, 'falha na análise do currículo')
      const failed = await updateResumeAnalysis(deps.db, row.id, {
        error: 'Não foi possível analisar este currículo. Tente enviar novamente.',
      })
      return reply.status(201).send({ resume: mapResume(failed ?? row) })
    }
  })

  app.get('/resumes', { preHandler: guard }, async (request) => {
    const claims = requireUser(request)
    const rows = await listResumes(deps.db, claims.sub)
    return { items: rows.map(mapResume) }
  })

  app.get('/resumes/:id', { preHandler: guard }, async (request) => {
    const claims = requireUser(request)
    const { id } = parseWith(idParamsSchema, request.params)
    const row = await findResume(deps.db, claims.sub, id)
    if (!row) throw notFound('Currículo não encontrado.')
    return { resume: mapResume(row) }
  })

  app.get('/resumes/:id/analysis', { preHandler: guard }, async (request) => {
    const claims = requireUser(request)
    const { id } = parseWith(idParamsSchema, request.params)
    const row = await findResume(deps.db, claims.sub, id)
    if (!row) throw notFound('Currículo não encontrado.')
    if (row.status !== 'processed' || !row.analysis) {
      throw conflict(
        row.status === 'failed'
          ? 'A análise deste currículo falhou. Envie o arquivo novamente.'
          : 'A análise do currículo ainda está em processamento.',
        'RESUME_NOT_READY',
      )
    }
    return { analysis: row.analysis }
  })

  app.patch('/resumes/:id', { preHandler: guard }, async (request) => {
    const claims = requireUser(request)
    const { id } = parseWith(idParamsSchema, request.params)
    const body = parseWith(resumePatchSchema, request.body)
    const current = await findResume(deps.db, claims.sub, id)
    if (!current) throw notFound('Currículo não encontrado.')

    if (!body.isPrimary) {
      return { resume: mapResume(current) }
    }

    const row = await setPrimaryResume(deps.db, claims.sub, id)
    if (!row) throw notFound('Currículo não encontrado.')
    return { resume: mapResume(row) }
  })

  app.delete('/resumes/:id', { preHandler: guard }, async (request, reply) => {
    const claims = requireUser(request)
    const { id } = parseWith(idParamsSchema, request.params)
    const removed = await deleteResume(deps.db, claims.sub, id)
    if (!removed) throw notFound('Currículo não encontrado.')
    await deps.storage.remove(removed.storage_path).catch(() => undefined)
    return reply.status(204).send()
  })

  app.get('/resumes/:id/file', { preHandler: guard }, async (request, reply) => {
    const claims = requireUser(request)
    const { id } = parseWith(idParamsSchema, request.params)
    const row = await findResume(deps.db, claims.sub, id)
    if (!row) throw notFound('Currículo não encontrado.')

    const signed = await deps.storage.signedUrl(row.storage_path, 3600)
    if (signed) {
      return reply.redirect(signed, 302)
    }

    const buffer = await deps.storage.read(row.storage_path).catch(() => null)
    if (!buffer) throw notFound('Arquivo do currículo não encontrado.')

    reply.header('Content-Type', 'application/pdf')
    reply.header('Content-Disposition', `inline; filename="${row.filename.replace(/"/g, '')}"`)
    reply.header('Cache-Control', 'private, no-store')
    return reply.send(buffer)
  })
}
