import type { FastifyInstance, LightMyRequestResponse } from 'fastify'
import { randomUUID } from 'node:crypto'
import { buildApp } from '../src/app.js'
import type { AppConfig } from '../src/config.js'
import { createDb, type Db } from '../src/db/index.js'
import { migrate } from '../src/db/migrate.js'
import type { AiClient, AiAnswerResult, AiStartResult, InterviewContext } from '../src/services/ai-client.js'
import { MemoryStorage } from '../src/services/storage.js'
import type { AnswerEvaluation, InterviewReport, QuestionPlan, ResumeAnalysis } from '../src/types.js'

export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? 'postgresql://postgres:postgres@localhost:55432/interviewai_test'

export function testConfig(): AppConfig {
  return {
    nodeEnv: 'test',
    host: '127.0.0.1',
    port: 0,
    logLevel: 'silent',
    databaseUrl: TEST_DATABASE_URL,
    databaseSsl: false,
    runMigrations: false,
    jwtSecret: 'test-secret-with-at-least-32-characters!!',
    accessTokenTtl: 900,
    refreshTokenTtl: 2_592_000,
    corsOrigins: ['http://localhost:5173'],
    cookieSecure: false,
    cookieSameSite: 'lax',
    aiServiceUrl: 'http://localhost:9999',
    aiInternalSecret: 'test-internal-secret',
    aiTimeoutMs: 5_000,
    storageDir: './.storage-test',
  }
}

export const resumeAnalysis: ResumeAnalysis = {
  summary: 'Desenvolvedor Full Stack com experiência em Java e React.',
  objective: 'Atuar como desenvolvedor pleno.',
  skills: ['Java', 'Spring Boot', 'React', 'PostgreSQL', 'AWS'],
  softSkills: ['Comunicação', 'Colaboração'],
  experiences: [
    {
      role: 'Desenvolvedor Full Stack',
      company: 'Nuvem Labs',
      period: '2023 — atual',
      location: 'São Paulo',
      highlights: ['Migração para microserviços', 'APIs REST'],
    },
  ],
  education: [{ degree: 'Ciência da Computação', school: 'USP', period: '2018 — 2022' }],
  languages: [{ name: 'Português', level: 'Nativo' }],
  certifications: ['AWS Certified Cloud Practitioner'],
  projects: [{ name: 'DevMetrics', description: 'Dashboard open source.' }],
  gaps: ['Kubernetes em produção'],
}

const plan: QuestionPlan[] = [
  {
    id: 'q1',
    text: 'Explique o que é injeção de dependência no Spring Boot.',
    topic: 'Spring Boot',
    type: 'technical',
    difficulty: 'intermediária',
    keywords: ['spring', 'injeção', 'dependência'],
    followUp: 'Como você aplica isso em testes?',
  },
  {
    id: 'q2',
    text: 'Conte sobre um projeto de que você se orgulha.',
    topic: 'Projetos',
    type: 'behavioral',
    difficulty: 'intermediária',
    keywords: ['projeto', 'resultado'],
  },
]

function makeEvaluation(context: InterviewContext, question: QuestionPlan, answer: string, index: number): AnswerEvaluation {
  const score = Math.min(96, 50 + Math.round(answer.length / 6))
  return {
    id: randomUUID(),
    question: question.text,
    answer,
    type: question.type,
    topic: question.topic,
    score,
    strengths: [`Domínio de ${question.topic}`],
    weaknesses: ['Poderia trazer mais métricas'],
    feedback: `Resposta ${index + 1} registrada para ${context.config.jobTitle}.`,
  }
}

export class FakeAi implements AiClient {
  async analyzeResume(): Promise<ResumeAnalysis> {
    return resumeAnalysis
  }

  async startInterview(context: InterviewContext): Promise<AiStartResult> {
    return {
      messages: [`Olá, ${context.candidateName.split(' ')[0]}! Sou a Ava.`, 'Vamos começar sua entrevista.'],
      plan,
      currentQuestion: plan[0]!,
    }
  }

  async answerInterview(state: InterviewContext & { currentQuestion: QuestionPlan | null }, answer: string): Promise<AiAnswerResult> {
    const current = state.currentQuestion!
    const evaluation = makeEvaluation(state, current, answer, 0)
    const isLast = current.id === 'q2' || current.id === 'q1-fu'

    if (current.id === 'q1' && answer.toLowerCase().includes('curta')) {
      const followUp: QuestionPlan = {
        ...current,
        id: 'q1-fu',
        text: current.followUp ?? 'Detalhe mais, por favor.',
        difficulty: 'avançada',
      }
      return {
        evaluation,
        messages: ['Obrigado. Vou aprofundar esse ponto antes de seguir.'],
        nextQuestion: followUp,
        nextIndex: 0,
        isFollowUp: true,
        followUpsUsed: [current.topic],
        finished: false,
      }
    }

    const next = isLast ? null : plan[1]!
    return {
      evaluation,
      messages: isLast
        ? ['Encerramos por aqui! Obrigado pelo tempo e pelas respostas.']
        : ['Boa resposta. Vamos ao próximo tema.'],
      nextQuestion: next,
      nextIndex: isLast ? plan.length : 1,
      isFollowUp: false,
      followUpsUsed: [],
      finished: isLast,
    }
  }

  async speakQuestion(): Promise<Buffer> {
    // WAV mínimo (44 bytes, PCM 24 kHz mono) usado para validar a rota de áudio.
    return Buffer.from(
      '524946462400000057415645666d74201000000001000100c05d000080bb0000020010006461746100000000',
      'hex',
    )
  }

  async buildReport(input: {
    context: InterviewContext
    evaluations: AnswerEvaluation[]
    answeredCount: number
    totalQuestions: number
  }): Promise<InterviewReport> {
    const overall = input.evaluations.length
      ? Math.round(input.evaluations.reduce((total, evaluation) => total + evaluation.score, 0) / input.evaluations.length)
      : 0

    return {
      overall,
      technical: overall,
      behavioral: overall,
      clarity: Math.min(100, overall + 2),
      organization: Math.max(0, overall - 2),
      summary:
        input.evaluations.length === 0
          ? 'A entrevista não teve respostas registradas.'
          : `Você concluiu ${input.evaluations.length} de ${input.totalQuestions} perguntas.`,
      answeredCount: input.answeredCount,
      totalQuestions: input.totalQuestions,
      strengths: ['Comunicação clara'],
      improvements: ['Trazer exemplos concretos'],
      studyPlan: [
        {
          topic: 'Spring Boot',
          priority: 'média',
          why: 'Aprofundar o tema.',
          actions: ['Ler documentação', 'Praticar com projeto'],
        },
      ],
      evaluations: input.evaluations,
      generatedAt: new Date().toISOString(),
    }
  }
}

export interface TestContext {
  app: FastifyInstance
  db: Db
  storage: MemoryStorage
}

export async function createTestContext(): Promise<TestContext> {
  const config = testConfig()
  const db = createDb(config.databaseUrl)
  await migrate(db)
  const storage = new MemoryStorage()
  const app = buildApp({ config, db, ai: new FakeAi(), storage })
  await app.ready()
  return { app, db, storage }
}

export function cookiesFrom(response: LightMyRequestResponse): string {
  const header = response.headers['set-cookie']
  const entries = Array.isArray(header) ? header : header ? [header] : []
  return entries.map((entry) => entry.split(';')[0]).join('; ')
}

export async function registerUser(
  app: FastifyInstance,
  overrides: { name?: string; email?: string; password?: string } = {},
): Promise<{ cookie: string; accessToken: string; user: { id: string; email: string; name: string } }> {
  const email = overrides.email ?? `user-${randomUUID()}@example.com`
  const response = await app.inject({
    method: 'POST',
    url: '/auth/register',
    payload: {
      name: overrides.name ?? 'Lucas Almeida',
      email,
      password: overrides.password ?? 'senha-segura-123',
    },
  })
  if (response.statusCode !== 201) {
    throw new Error(`Falha ao registrar usuário: ${response.statusCode} ${response.body}`)
  }
  const body = response.json() as { accessToken: string; user: { id: string; email: string; name: string } }
  return { cookie: cookiesFrom(response), accessToken: body.accessToken, user: body.user }
}

export function pdfPayload(boundary = '----interviewai-test') {
  const pdf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF')
  const head = Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="curriculo.pdf"\r\nContent-Type: application/pdf\r\n\r\n`,
  )
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`)
  return {
    body: Buffer.concat([head, pdf, tail]),
    contentType: `multipart/form-data; boundary=${boundary}`,
  }
}
