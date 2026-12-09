import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { AppConfig } from '../config.js'
import { serviceUnavailable } from '../lib/errors.js'
import type {
  AnswerEvaluation,
  ChatMessage,
  InterviewConfig,
  InterviewReport,
  QuestionPlan,
  ResumeAnalysis,
} from '../types.js'

const areaSchema = z.enum(['fullstack', 'backend', 'frontend', 'data', 'ai', 'admin', 'accounting', 'other'])
const levelSchema = z.enum(['intern', 'junior', 'mid', 'senior'])
const typeSchema = z.enum(['technical', 'behavioral', 'mixed'])

const resumeAnalysisSchema = z.object({
  summary: z.string(),
  objective: z.string(),
  skills: z.array(z.string()),
  softSkills: z.array(z.string()),
  experiences: z.array(
    z.object({
      role: z.string(),
      company: z.string(),
      period: z.string(),
      location: z
        .string()
        .nullish()
        .transform((value) => value ?? undefined),
      highlights: z.array(z.string()),
    }),
  ),
  education: z.array(z.object({ degree: z.string(), school: z.string(), period: z.string() })),
  languages: z.array(z.object({ name: z.string(), level: z.string() })),
  certifications: z.array(z.string()),
  projects: z.array(z.object({ name: z.string(), description: z.string() })),
  gaps: z.array(z.string()),
})

const questionSchema = z.object({
  id: z.string().optional(),
  text: z.string(),
  topic: z.string(),
  type: z.enum(['technical', 'behavioral']),
  difficulty: z.string(),
  keywords: z.array(z.string()).default([]),
  followUp: z.string().nullish(),
})

const evaluationSchema = z.object({
  id: z.string().optional(),
  question: z.string(),
  answer: z.string(),
  type: z.enum(['technical', 'behavioral']),
  topic: z.string(),
  score: z.number().int().min(0).max(100),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  feedback: z.string(),
})

const reportSchema = z.object({
  overall: z.number().int().min(0).max(100),
  technical: z.number().int().min(0).max(100),
  behavioral: z.number().int().min(0).max(100),
  clarity: z.number().int().min(0).max(100),
  organization: z.number().int().min(0).max(100),
  summary: z.string(),
  answeredCount: z.number().int(),
  totalQuestions: z.number().int(),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  studyPlan: z.array(
    z.object({
      topic: z.string(),
      priority: z.enum(['alta', 'média', 'baixa']),
      why: z.string(),
      actions: z.array(z.string()),
    }),
  ),
  evaluations: z.array(evaluationSchema),
  generatedAt: z.string().optional(),
})

function normalizePlan(plan: z.infer<typeof questionSchema>): QuestionPlan {
  return {
    id: plan.id ?? randomUUID(),
    text: plan.text,
    topic: plan.topic,
    type: plan.type,
    difficulty: plan.difficulty,
    keywords: plan.keywords,
    followUp: plan.followUp ?? undefined,
  }
}

export interface InterviewContext {
  interviewId: string
  userId?: string
  candidateName: string
  config: InterviewConfig
  resume: { filename: string; analysis: ResumeAnalysis } | null
}

export interface AiInterviewState extends InterviewContext {
  messages: ChatMessage[]
  plan: QuestionPlan[]
  currentIndex: number
  currentQuestion: QuestionPlan | null
  isFollowUp: boolean
  followUpsUsed: string[]
}

export interface AiStartResult {
  messages: string[]
  plan: QuestionPlan[]
  currentQuestion: QuestionPlan
}

export interface AiAnswerResult {
  evaluation: AnswerEvaluation
  messages: string[]
  nextQuestion: QuestionPlan | null
  nextIndex: number
  isFollowUp: boolean
  followUpsUsed: string[]
  finished: boolean
}

export interface AiClient {
  analyzeResume(input: { buffer: Buffer; filename: string; userId: string }): Promise<ResumeAnalysis>
  startInterview(context: InterviewContext): Promise<AiStartResult>
  answerInterview(state: AiInterviewState, answer: string): Promise<AiAnswerResult>
  speakQuestion(text: string): Promise<Buffer>
  buildReport(input: {
    context: InterviewContext
    evaluations: AnswerEvaluation[]
    answeredCount: number
    totalQuestions: number
  }): Promise<InterviewReport>
}

export function createAiClient(config: AppConfig): AiClient {
  async function request(path: string, init: RequestInit): Promise<unknown> {
    let response: Response
    try {
      response = await fetch(`${config.aiServiceUrl}${path}`, {
        ...init,
        signal: AbortSignal.timeout(config.aiTimeoutMs),
        headers: {
          'x-internal-secret': config.aiInternalSecret,
          ...(init.headers ?? {}),
        },
      })
    } catch (error) {
      throw serviceUnavailable(
        'O serviço de IA está indisponível no momento. Tente novamente em instantes.',
        'AI_UNAVAILABLE',
        { cause: (error as Error).message },
      )
    }

    if (!response.ok) {
      const detail = await response.text().catch(() => '')
      throw serviceUnavailable('O serviço de IA não conseguiu processar a solicitação.', 'AI_ERROR', {
        status: response.status,
        detail: detail.slice(0, 800),
      })
    }

    try {
      return (await response.json()) as unknown
    } catch {
      throw serviceUnavailable('Resposta inválida do serviço de IA.', 'AI_INVALID_RESPONSE')
    }
  }

  async function postJson(path: string, body: unknown): Promise<unknown> {
    return request(path, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    })
  }

  async function requestBinary(path: string, init: RequestInit): Promise<Buffer> {
    let response: Response
    try {
      response = await fetch(`${config.aiServiceUrl}${path}`, {
        ...init,
        signal: AbortSignal.timeout(config.aiTimeoutMs),
        headers: {
          'x-internal-secret': config.aiInternalSecret,
          ...(init.headers ?? {}),
        },
      })
    } catch (error) {
      throw serviceUnavailable(
        'O serviço de IA está indisponível no momento. Tente novamente em instantes.',
        'AI_UNAVAILABLE',
        { cause: (error as Error).message },
      )
    }

    if (!response.ok) {
      const detail = await response.text().catch(() => '')
      throw serviceUnavailable('Não foi possível gerar o áudio da pergunta.', 'AI_TTS_ERROR', {
        status: response.status,
        detail: detail.slice(0, 800),
      })
    }

    try {
      return Buffer.from(await response.arrayBuffer())
    } catch {
      throw serviceUnavailable('Resposta de áudio inválida do serviço de IA.', 'AI_INVALID_RESPONSE')
    }
  }

  function parse<T>(schema: z.ZodType<T>, value: unknown): T {
    const result = schema.safeParse(value)
    if (!result.success) {
      throw serviceUnavailable('O serviço de IA retornou dados em formato inesperado.', 'AI_INVALID_RESPONSE', {
        issues: result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message })),
      })
    }
    return result.data
  }

  return {
    async analyzeResume({ buffer, filename, userId }) {
      const form = new FormData()
      form.append('file', new Blob([new Uint8Array(buffer)], { type: 'application/pdf' }), filename)
      form.append('userId', userId)
      const data = await request('/ai/resumes/analyze', { method: 'POST', body: form })
      return parse(z.object({ analysis: resumeAnalysisSchema }), data).analysis
    },

    async startInterview(context) {
      const data = await postJson('/ai/interviews/start', context)
      const parsed = parse(
        z.object({
          messages: z.array(z.string()).min(1),
          plan: z.array(questionSchema).min(1),
          currentQuestion: questionSchema,
        }),
        data,
      )
      return {
        messages: parsed.messages,
        plan: parsed.plan.map(normalizePlan),
        currentQuestion: normalizePlan(parsed.currentQuestion),
      }
    },

    async answerInterview(state, answer) {
      const data = await postJson('/ai/interviews/answer', { ...state, answer })
      const parsed = parse(
        z.object({
          evaluation: evaluationSchema,
          messages: z.array(z.string()),
          nextQuestion: questionSchema.nullable(),
          nextIndex: z.number().int().min(0),
          isFollowUp: z.boolean(),
          followUpsUsed: z.array(z.string()),
          finished: z.boolean(),
        }),
        data,
      )
      return {
        evaluation: {
          ...parsed.evaluation,
          id: parsed.evaluation.id ?? randomUUID(),
        },
        messages: parsed.messages,
        nextQuestion: parsed.nextQuestion ? normalizePlan(parsed.nextQuestion) : null,
        nextIndex: parsed.nextIndex,
        isFollowUp: parsed.isFollowUp,
        followUpsUsed: parsed.followUpsUsed,
        finished: parsed.finished,
      }
    },

    async speakQuestion(text) {
      return requestBinary('/ai/speech', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text }),
      })
    },

    async buildReport(input) {
      const data = await postJson('/ai/interviews/report', {
        context: input.context,
        evaluations: input.evaluations,
        answeredCount: input.answeredCount,
        totalQuestions: input.totalQuestions,
      })
      const parsed = parse(z.object({ report: reportSchema }), data).report
      return {
        ...parsed,
        evaluations: parsed.evaluations.map((evaluation) => ({
          ...evaluation,
          id: evaluation.id ?? randomUUID(),
        })),
        generatedAt: parsed.generatedAt ?? new Date().toISOString(),
      }
    },
  }
}

export const aiSchemas = { areaSchema, levelSchema, typeSchema }
