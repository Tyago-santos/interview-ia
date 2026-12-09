import { randomUUID } from 'node:crypto'
import type { FastifyInstance } from 'fastify'
import type { AppDeps } from '../deps.js'
import { authGuard, requireUser } from '../lib/auth.js'
import { badRequest, conflict, notFound } from '../lib/errors.js'
import { parseWith } from '../lib/http.js'
import {
  createInterviewDraft,
  deleteInterview,
  findInterview,
  listInterviews,
  mapInterview,
  saveInterviewState,
  type InterviewRow,
} from '../repositories/interviews.js'
import { findPrimaryResume, findResume, type ResumeRow } from '../repositories/resumes.js'
import { findUserById } from '../repositories/users.js'
import {
  answerSchema,
  createInterviewSchema,
  idParamsSchema,
  listQuerySchema,
} from '../schemas.js'
import type { AiClient, InterviewContext } from '../services/ai-client.js'
import type { ChatMessage, Interview, InterviewConfig, ResumeAnalysis } from '../types.js'

const AREA_LABELS: Record<Interview['area'], string> = {
  fullstack: 'Desenvolvimento Full Stack',
  backend: 'Backend',
  frontend: 'Frontend',
  data: 'Ciência de Dados',
  ai: 'Inteligência Artificial',
  admin: 'Administração',
  accounting: 'Contabilidade',
  other: 'Outras áreas',
}

function message(role: ChatMessage['role'], text: string, at = new Date().toISOString()): ChatMessage {
  return { id: randomUUID(), role, text, at }
}

function configFromRow(row: InterviewRow): InterviewConfig {
  return {
    jobTitle: row.job_title,
    jobDescription: row.job_description,
    area: row.area,
    level: row.level,
    type: row.type,
    duration: row.duration,
    resumeId: row.resume_id ?? undefined,
  }
}

async function loadContext(
  deps: AppDeps,
  userId: string,
  row: InterviewRow,
  resumeParam?: ResumeRow | null,
): Promise<InterviewContext> {
  const user = await findUserById(deps.db, userId)
  if (!user) throw notFound('Usuário não encontrado.')

  const resume =
    resumeParam !== undefined
      ? resumeParam
      : row.resume_id
        ? await findResume(deps.db, userId, row.resume_id)
        : await findPrimaryResume(deps.db, userId)

  let resumeContext: { filename: string; analysis: ResumeAnalysis } | null = null
  if (resume?.analysis) {
    resumeContext = { filename: resume.filename, analysis: resume.analysis }
  }

  return {
    userId,
    interviewId: row.id,
    candidateName: user.name,
    config: configFromRow(row),
    resume: resumeContext,
  }
}

async function startExisting(
  deps: AppDeps,
  userId: string,
  row: InterviewRow,
  resume?: ResumeRow | null,
): Promise<Interview> {
  const context = await loadContext(deps, userId, row, resume)
  const result = await deps.ai.startInterview(context)
  const now = new Date().toISOString()

  const state: Interview = {
    ...mapInterview(row),
    status: 'in_progress',
    startedAt: now,
    finishedAt: undefined,
    overallScore: undefined,
    resumeId: resume?.id ?? row.resume_id ?? undefined,
    messages: [
      ...result.messages.map((text) => message('interviewer', text, now)),
      message('interviewer', `Vamos começar.\n\n${result.currentQuestion.text}`, now),
    ],
    plan: result.plan,
    currentIndex: 0,
    currentQuestion: result.currentQuestion,
    isFollowUp: false,
    followUpsUsed: [],
    evaluations: [],
    report: undefined,
    finishedAnnounced: false,
  }

  const saved = await saveInterviewState(deps.db, userId, state)
  if (!saved) throw notFound('Entrevista não encontrada.')
  return mapInterview(saved)
}

function averageScore(evaluations: Interview['evaluations']): number {
  if (evaluations.length === 0) return 0
  return Math.round(evaluations.reduce((total, evaluation) => total + evaluation.score, 0) / evaluations.length)
}

export function registerInterviewRoutes(app: FastifyInstance, deps: AppDeps): void {
  const guard = authGuard(deps.config)

  app.post('/interviews', { preHandler: guard }, async (request, reply) => {
    const claims = requireUser(request)
    const body = parseWith(createInterviewSchema, request.body)

    let resume: ResumeRow | null = null
    if (body.resumeId) {
      resume = await findResume(deps.db, claims.sub, body.resumeId)
      if (!resume || resume.status !== 'processed' || !resume.analysis) {
        throw badRequest('O currículo selecionado não está disponível para entrevistas.', [
          { path: 'resumeId', message: 'Envie e aguarde a análise do currículo.' },
        ])
      }
    }

    const jobTitle = body.jobTitle || `Vaga em ${AREA_LABELS[body.area]}`
    const draft = await createInterviewDraft(deps.db, {
      userId: claims.sub,
      resumeId: resume?.id ?? null,
      jobTitle,
      jobDescription: body.jobDescription,
      area: body.area,
      level: body.level,
      type: body.type,
      duration: body.duration,
    })

    try {
      const interview = await startExisting(deps, claims.sub, draft, resume)
      return reply.status(201).send({ interview })
    } catch (error) {
      await deleteInterview(deps.db, claims.sub, draft.id)
      throw error
    }
  })

  app.post('/interviews/:id/start', { preHandler: guard }, async (request) => {
    const claims = requireUser(request)
    const { id } = parseWith(idParamsSchema, request.params)
    const row = await findInterview(deps.db, claims.sub, id)
    if (!row) throw notFound('Entrevista não encontrada.')
    if (row.status === 'completed') return { interview: mapInterview(row) }
    if ((row.messages?.length ?? 0) > 0) return { interview: mapInterview(row) }

    const interview = await startExisting(deps, claims.sub, row)
    return { interview }
  })

  app.get('/interviews', { preHandler: guard }, async (request) => {
    const claims = requireUser(request)
    const query = parseWith(listQuerySchema, request.query)
    const result = await listInterviews(deps.db, claims.sub, query)
    return { ...result, page: query.page, pageSize: query.pageSize }
  })

  app.get('/history', { preHandler: guard }, async (request) => {
    const claims = requireUser(request)
    const query = parseWith(listQuerySchema, request.query)
    const result = await listInterviews(deps.db, claims.sub, query)
    return { ...result, page: query.page, pageSize: query.pageSize }
  })

  app.get('/interviews/:id', { preHandler: guard }, async (request) => {
    const claims = requireUser(request)
    const { id } = parseWith(idParamsSchema, request.params)
    const row = await findInterview(deps.db, claims.sub, id)
    if (!row) throw notFound('Entrevista não encontrada.')
    return { interview: mapInterview(row) }
  })

  app.post('/interviews/:id/speech', { preHandler: guard }, async (request, reply) => {
    const claims = requireUser(request)
    const { id } = parseWith(idParamsSchema, request.params)
    const row = await findInterview(deps.db, claims.sub, id)
    if (!row) throw notFound('Entrevista não encontrada.')

    const question = mapInterview(row).currentQuestion?.text
    if (!question) throw conflict('Não há pergunta ativa nesta entrevista.', 'NO_ACTIVE_QUESTION')

    const audio = await deps.ai.speakQuestion(question)
    return reply
      .header('Cache-Control', 'private, max-age=3600')
      .type('audio/wav')
      .send(audio)
  })

  app.post('/interviews/:id/answers', { preHandler: guard }, async (request, reply) => {
    const claims = requireUser(request)
    const { id } = parseWith(idParamsSchema, request.params)
    const { text } = parseWith(answerSchema, request.body)
    const row = await findInterview(deps.db, claims.sub, id)
    if (!row) throw notFound('Entrevista não encontrada.')
    if (row.status === 'completed') throw conflict('Esta entrevista já foi concluída.', 'INTERVIEW_COMPLETED')

    const state = mapInterview(row)
    if (!state.currentQuestion) throw conflict('Não há pergunta ativa nesta entrevista.', 'NO_ACTIVE_QUESTION')

    const context = await loadContext(deps, claims.sub, row)
    const result = await deps.ai.answerInterview(
      {
        ...context,
        messages: state.messages,
        plan: state.plan,
        currentIndex: state.currentIndex,
        currentQuestion: state.currentQuestion,
        isFollowUp: state.isFollowUp,
        followUpsUsed: state.followUpsUsed,
      },
      text,
    )

    const now = new Date().toISOString()
    const finished = result.finished || !result.nextQuestion
    const replyTexts = [...result.messages]
    if (result.nextQuestion) replyTexts.push(result.nextQuestion.text)
    if (finished && replyTexts.length === 0) {
      replyTexts.push(
        `Encerramos por aqui! Obrigado pelo tempo e pelas respostas — você concluiu ${
          state.evaluations.length + 1
        } ${state.evaluations.length === 0 ? 'pergunta' : 'perguntas'}.`,
      )
    }

    const evaluations = [...state.evaluations, result.evaluation]
    const next: Interview = {
      ...state,
      messages: [
        ...state.messages,
        message('candidate', text, now),
        ...replyTexts.map((reply) => message('interviewer', reply, now)),
      ],
      evaluations,
      currentIndex: result.nextIndex,
      currentQuestion: finished ? null : result.nextQuestion,
      isFollowUp: result.isFollowUp,
      followUpsUsed: result.followUpsUsed,
    }

    let report: Interview['report']
    if (finished) {
      try {
        report = await deps.ai.buildReport({
          context,
          evaluations,
          answeredCount: evaluations.length,
          totalQuestions: state.plan.length,
        })
      } catch (error) {
        request.log.error({ err: error, interviewId: id }, 'falha ao gerar relatório automático')
      }

      next.status = 'completed'
      next.finishedAt = now
      next.overallScore = report?.overall ?? averageScore(evaluations)
      next.report = report
      next.finishedAnnounced = true
    }

    const saved = await saveInterviewState(deps.db, claims.sub, next)
    if (!saved) throw notFound('Entrevista não encontrada.')

    return reply.send({
      interview: mapInterview(saved),
      evaluation: result.evaluation,
      finished,
      reportReady: Boolean(saved.report),
    })
  })

  app.post('/interviews/:id/finish', { preHandler: guard }, async (request) => {
    const claims = requireUser(request)
    const { id } = parseWith(idParamsSchema, request.params)
    const row = await findInterview(deps.db, claims.sub, id)
    if (!row) throw notFound('Entrevista não encontrada.')
    if (row.status === 'completed' && row.report) return { interview: mapInterview(row) }

    const state = mapInterview(row)
    const context = await loadContext(deps, claims.sub, row)
    const report = await deps.ai.buildReport({
      context,
      evaluations: state.evaluations,
      answeredCount: state.evaluations.length,
      totalQuestions: state.plan.length,
    })

    const now = new Date().toISOString()
    const next: Interview = {
      ...state,
      status: 'completed',
      finishedAt: state.finishedAt ?? now,
      overallScore: report.overall,
      currentQuestion: null,
      report,
      finishedAnnounced: true,
    }

    if (!state.finishedAnnounced) {
      next.messages = [
        ...state.messages,
        message(
          'interviewer',
          'Sem problemas — encerramos aqui. Vou consolidar o que foi respondido até agora e gerar seu relatório parcial.',
          now,
        ),
      ]
    }

    const saved = await saveInterviewState(deps.db, claims.sub, next)
    if (!saved) throw notFound('Entrevista não encontrada.')
    return { interview: mapInterview(saved) }
  })

  app.get('/interviews/:id/report', { preHandler: guard }, async (request) => {
    const claims = requireUser(request)
    const { id } = parseWith(idParamsSchema, request.params)
    const row = await findInterview(deps.db, claims.sub, id)
    if (!row) throw notFound('Entrevista não encontrada.')
    if (row.report) return { report: row.report }
    if (row.status !== 'completed') {
      throw conflict('Finalize a entrevista para gerar o relatório.', 'REPORT_NOT_READY')
    }

    const state = mapInterview(row)
    const context = await loadContext(deps, claims.sub, row)
    const report = await deps.ai.buildReport({
      context,
      evaluations: state.evaluations,
      answeredCount: state.evaluations.length,
      totalQuestions: state.plan.length,
    })
    const saved = await saveInterviewState(deps.db, claims.sub, {
      ...state,
      overallScore: report.overall,
      report,
    })
    return { report: saved?.report ?? report }
  })
}
