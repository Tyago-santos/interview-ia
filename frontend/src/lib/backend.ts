import { ApiError, api, setAccessToken } from './api'
import type {
  Interview,
  InterviewConfig,
  InterviewReport,
  Resume,
  User,
} from '@/types'

export interface SessionResponse {
  user: User
  accessToken: string
}

export interface ResumeListResponse {
  items: Resume[]
}

export interface ResumeResponse {
  resume: Resume
}

export interface InterviewSummary {
  id: string
  jobTitle: string
  area: Interview['area']
  level: Interview['level']
  type: Interview['type']
  duration: Interview['duration']
  status: Interview['status']
  startedAt: string
  finishedAt?: string
  overallScore?: number
  answeredCount: number
}

export interface InterviewListResponse {
  items: InterviewSummary[]
  total: number
  page: number
  pageSize: number
}

export interface InterviewResponse {
  interview: Interview
}

export interface AnswerResponse extends InterviewResponse {
  finished: boolean
  reportReady: boolean
}

export interface ReportResponse {
  report: InterviewReport
}

/** Converte o resumo retornado por GET /history em um Interview utilizável pela UI. */
export function summaryToInterview(summary: InterviewSummary): Interview {
  return {
    id: summary.id,
    jobTitle: summary.jobTitle,
    area: summary.area,
    level: summary.level,
    type: summary.type,
    duration: summary.duration,
    status: summary.status,
    startedAt: summary.startedAt,
    finishedAt: summary.finishedAt,
    overallScore: summary.overallScore,
    messages: [],
    plan: [],
    currentIndex: 0,
    currentQuestion: null,
    isFollowUp: false,
    followUpsUsed: [],
    evaluations: [],
    report: undefined,
  }
}

export function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    const body = error.details as
      | { message?: string; details?: Array<{ message?: string }> }
      | undefined
    const firstDetail = Array.isArray(body?.details) ? body?.details[0]?.message : undefined
    return firstDetail ?? body?.message ?? error.message
  }
  if (error instanceof Error && error.message) return error.message
  return 'Não foi possível concluir a requisição.'
}

export const backend = {
  async login(email: string, password: string): Promise<SessionResponse> {
    const session = await api.post<SessionResponse>('/auth/login', { email, password })
    setAccessToken(session.accessToken)
    return session
  },

  async register(input: { name: string; email: string; password: string }): Promise<SessionResponse> {
    const session = await api.post<SessionResponse>('/auth/register', input)
    setAccessToken(session.accessToken)
    return session
  },

  async refresh(): Promise<SessionResponse> {
    const session = await api.post<SessionResponse>('/auth/refresh')
    setAccessToken(session.accessToken)
    return session
  },

  async logout(): Promise<void> {
    try {
      await api.post<void>('/auth/logout')
    } finally {
      setAccessToken(null)
    }
  },

  async me(): Promise<User> {
    const { user } = await api.get<{ user: User }>('/users/me')
    return user
  },

  async updateProfile(patch: Partial<User>): Promise<User> {
    const payload: Record<string, unknown> = {}
    for (const key of [
      'name',
      'headline',
      'location',
      'bio',
      'phone',
      'linkedin',
      'github',
      'website',
      'skills',
    ] as const) {
      if (patch[key] !== undefined) payload[key] = patch[key]
    }
    const { user } = await api.patch<{ user: User }>('/users/me', payload)
    return user
  },

  async listResumes(): Promise<Resume[]> {
    const { items } = await api.get<ResumeListResponse>('/resumes')
    return items
  },

  async getResume(id: string): Promise<Resume> {
    const { resume } = await api.get<ResumeResponse>(`/resumes/${id}`)
    return resume
  },

  async uploadResume(file: File, isPrimary: boolean): Promise<Resume> {
    const form = new FormData()
    form.append('file', file, file.name)
    const { resume } = await api.upload<ResumeResponse>(
      `/resumes?isPrimary=${isPrimary ? 'true' : 'false'}`,
      form,
      // A análise roda de forma síncrona no backend e pode levar alguns segundos.
      180_000,
    )
    return resume
  },

  async deleteResume(id: string): Promise<void> {
    await api.delete<void>(`/resumes/${id}`)
  },

  async setPrimaryResume(id: string): Promise<void> {
    await api.patch<ResumeResponse>(`/resumes/${id}`, { isPrimary: true })
  },

  async listInterviews(): Promise<InterviewSummary[]> {
    const { items } = await api.get<InterviewListResponse>('/history?page=1&pageSize=50')
    return items
  },

  async getInterview(id: string): Promise<Interview> {
    const { interview } = await api.get<InterviewResponse>(`/interviews/${id}`)
    return interview
  },

  async createInterview(config: InterviewConfig): Promise<Interview> {
    const { interview } = await api.post<InterviewResponse>(
      '/interviews',
      {
        jobTitle: config.jobTitle,
        jobDescription: config.jobDescription,
        area: config.area,
        level: config.level,
        type: config.type,
        duration: config.duration,
        resumeId: config.resumeId ?? null,
      },
      // A abertura da entrevista chama a IA para montar o plano.
      { timeoutMs: 180_000 },
    )
    return interview
  },

  async answerInterview(id: string, text: string): Promise<AnswerResponse> {
    return api.post<AnswerResponse>(`/interviews/${id}/answers`, { text }, { timeoutMs: 180_000 })
  },

  async speakQuestion(id: string): Promise<Blob> {
    return api.postBlob(`/interviews/${id}/speech`, { timeoutMs: 60_000 })
  },

  async finishInterview(id: string): Promise<Interview> {
    const { interview } = await api.post<InterviewResponse>(
      `/interviews/${id}/finish`,
      undefined,
      { timeoutMs: 180_000 },
    )
    return interview
  },

  async deleteInterview(id: string): Promise<void> {
    await api.delete<void>(`/interviews/${id}`)
  },
}
