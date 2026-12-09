import type { Db } from '../db/index.js'
import { toIso } from '../lib/http.js'
import type {
  AnswerEvaluation,
  ChatMessage,
  Interview,
  InterviewReport,
  InterviewStatus,
  InterviewSummary,
  QuestionPlan,
} from '../types.js'

export interface InterviewRow {
  [key: string]: unknown
  id: string
  user_id: string
  resume_id: string | null
  job_title: string
  job_description: string
  area: Interview['area']
  level: Interview['level']
  type: Interview['type']
  duration: Interview['duration']
  status: InterviewStatus
  started_at: Date | string | null
  finished_at: Date | string | null
  overall_score: number | null
  messages: ChatMessage[] | null
  plan: QuestionPlan[] | null
  current_index: number
  current_question: QuestionPlan | null
  is_follow_up: boolean
  follow_ups_used: string[] | null
  evaluations: AnswerEvaluation[] | null
  report: InterviewReport | null
  finished_announced: boolean
  created_at: Date | string
  updated_at: Date | string
}

export function mapInterview(row: InterviewRow): Interview {
  return {
    id: row.id,
    jobTitle: row.job_title,
    jobDescription: row.job_description || undefined,
    area: row.area,
    level: row.level,
    type: row.type,
    duration: row.duration,
    status: row.status,
    startedAt: toIso(row.started_at) ?? toIso(row.created_at) ?? new Date().toISOString(),
    finishedAt: toIso(row.finished_at),
    overallScore: row.overall_score ?? undefined,
    resumeId: row.resume_id ?? undefined,
    messages: row.messages ?? [],
    plan: row.plan ?? [],
    currentIndex: row.current_index,
    currentQuestion: row.current_question,
    isFollowUp: row.is_follow_up,
    followUpsUsed: row.follow_ups_used ?? [],
    evaluations: row.evaluations ?? [],
    report: row.report ?? undefined,
    finishedAnnounced: row.finished_announced,
  }
}

export interface InterviewListRow {
  [key: string]: unknown
  id: string
  job_title: string
  area: Interview['area']
  level: Interview['level']
  type: Interview['type']
  duration: Interview['duration']
  status: InterviewStatus
  started_at: Date | string | null
  finished_at: Date | string | null
  created_at: Date | string
  overall_score: number | null
  answered_count: number
}

export function mapInterviewSummary(row: InterviewListRow): InterviewSummary {
  return {
    id: row.id,
    jobTitle: row.job_title,
    area: row.area,
    level: row.level,
    type: row.type,
    duration: row.duration,
    status: row.status,
    startedAt: toIso(row.started_at) ?? toIso(row.created_at) ?? new Date().toISOString(),
    finishedAt: toIso(row.finished_at),
    overallScore: row.overall_score ?? undefined,
    answeredCount: Number(row.answered_count ?? 0),
  }
}

export async function createInterviewDraft(
  db: Db,
  input: {
    userId: string
    resumeId: string | null
    jobTitle: string
    jobDescription: string
    area: Interview['area']
    level: Interview['level']
    type: Interview['type']
    duration: Interview['duration']
  },
): Promise<InterviewRow> {
  const { rows } = await db.query<InterviewRow>(
    `insert into interviews (user_id, resume_id, job_title, job_description, area, level, type, duration)
     values ($1, $2, $3, $4, $5, $6, $7, $8)
     returning *`,
    [
      input.userId,
      input.resumeId,
      input.jobTitle,
      input.jobDescription,
      input.area,
      input.level,
      input.type,
      input.duration,
    ],
  )
  const row = rows[0]
  if (!row) throw new Error('Falha ao criar entrevista')
  return row
}

export async function findInterview(db: Db, userId: string, id: string): Promise<InterviewRow | null> {
  const { rows } = await db.query<InterviewRow>('select * from interviews where id = $1 and user_id = $2', [id, userId])
  return rows[0] ?? null
}

export async function saveInterviewState(db: Db, userId: string, state: Interview): Promise<InterviewRow | null> {
  const { rows } = await db.query<InterviewRow>(
    `update interviews set
       status = $3,
       started_at = coalesce(started_at, $4),
       finished_at = $5,
       overall_score = $6,
       messages = $7::jsonb,
       plan = $8::jsonb,
       current_index = $9,
       current_question = $10::jsonb,
       is_follow_up = $11,
       follow_ups_used = $12,
       evaluations = $13::jsonb,
       report = $14::jsonb,
       finished_announced = $15,
       resume_id = $16,
       updated_at = now()
     where id = $1 and user_id = $2
     returning *`,
    [
      state.id,
      userId,
      state.status,
      state.startedAt,
      state.finishedAt ?? null,
      state.overallScore ?? null,
      JSON.stringify(state.messages),
      JSON.stringify(state.plan),
      state.currentIndex,
      state.currentQuestion ? JSON.stringify(state.currentQuestion) : null,
      state.isFollowUp,
      state.followUpsUsed,
      JSON.stringify(state.evaluations),
      state.report ? JSON.stringify(state.report) : null,
      state.finishedAnnounced ?? false,
      state.resumeId ?? null,
    ],
  )
  return rows[0] ?? null
}

export interface InterviewFilters {
  search?: string
  area?: string
  type?: string
  status?: string
  page: number
  pageSize: number
}

function buildFilters(userId: string, filters: InterviewFilters) {
  const values: unknown[] = [userId]
  const where = ['user_id = $1']

  if (filters.search) {
    values.push(`%${filters.search}%`)
    where.push(`(job_title ilike $${values.length} or area ilike $${values.length})`)
  }
  if (filters.area && filters.area !== 'all') {
    values.push(filters.area)
    where.push(`area = $${values.length}`)
  }
  if (filters.type && filters.type !== 'all') {
    values.push(filters.type)
    where.push(`type = $${values.length}`)
  }
  if (filters.status && filters.status !== 'all') {
    values.push(filters.status)
    where.push(`status = $${values.length}`)
  }

  return { where: where.join(' and '), values }
}

export async function listInterviews(
  db: Db,
  userId: string,
  filters: InterviewFilters,
): Promise<{ items: InterviewSummary[]; total: number }> {
  const { where, values } = buildFilters(userId, filters)
  const offset = (filters.page - 1) * filters.pageSize

  const countPromise = db.query<{ count: string }>(`select count(*)::text as count from interviews where ${where}`, values)
  const pagePromise = db.query<InterviewListRow>(
    `select id, job_title, area, level, type, duration, status, started_at, finished_at, created_at,
            overall_score, jsonb_array_length(coalesce(evaluations, '[]'::jsonb)) as answered_count
     from interviews
     where ${where}
     order by (status = 'in_progress') desc, coalesce(finished_at, created_at) desc
     limit $${values.length + 1} offset $${values.length + 2}`,
    [...values, filters.pageSize, offset],
  )

  const [{ rows: countRows }, { rows }] = await Promise.all([countPromise, pagePromise])
  return {
    items: rows.map(mapInterviewSummary),
    total: Number(countRows[0]?.count ?? 0),
  }
}

export async function dashboardStats(
  db: Db,
  userId: string,
): Promise<{ completedCount: number; averageScore: number; bestScore: number; practiceMinutes: number }> {
  const { rows } = await db.query<{
    completed: string
    average_score: number
    best_score: number
    practice_minutes: string
  }>(
    `select
       count(*) filter (where status = 'completed')::text as completed,
       coalesce(round(avg(overall_score) filter (where status = 'completed')), 0)::int as average_score,
       coalesce(max(overall_score) filter (where status = 'completed'), 0)::int as best_score,
       coalesce(sum(duration) filter (where status = 'completed'), 0)::text as practice_minutes
     from interviews where user_id = $1`,
    [userId],
  )
  const row = rows[0]
  return {
    completedCount: Number(row?.completed ?? 0),
    averageScore: Number(row?.average_score ?? 0),
    bestScore: Number(row?.best_score ?? 0),
    practiceMinutes: Number(row?.practice_minutes ?? 0),
  }
}

export interface EvolutionPoint {
  date: string
  score: number
  jobTitle: string
}

export async function evolution(db: Db, userId: string, limit = 8): Promise<EvolutionPoint[]> {
  const { rows } = await db.query<{ job_title: string; overall_score: number; date: Date | string }>(
    `select job_title, overall_score, coalesce(finished_at, started_at, created_at) as date
     from interviews
     where user_id = $1 and status = 'completed' and overall_score is not null
     order by date desc
     limit $2`,
    [userId, limit],
  )
  return rows
    .map((row) => ({ date: toIso(row.date) ?? '', score: row.overall_score, jobTitle: row.job_title }))
    .reverse()
}

export async function recentInterviews(db: Db, userId: string, limit = 4): Promise<InterviewSummary[]> {
  const { rows } = await db.query<InterviewListRow>(
    `select id, job_title, area, level, type, duration, status, started_at, finished_at, created_at,
            overall_score, jsonb_array_length(coalesce(evaluations, '[]'::jsonb)) as answered_count
     from interviews
     where user_id = $1 and status = 'completed'
     order by coalesce(finished_at, created_at) desc
     limit $2`,
    [userId, limit],
  )
  return rows.map(mapInterviewSummary)
}

export async function findInProgressInterview(db: Db, userId: string): Promise<InterviewSummary | null> {
  const { rows } = await db.query<InterviewListRow>(
    `select id, job_title, area, level, type, duration, status, started_at, finished_at, created_at,
            overall_score, jsonb_array_length(coalesce(evaluations, '[]'::jsonb)) as answered_count
     from interviews
     where user_id = $1 and status = 'in_progress'
     order by created_at desc
     limit 1`,
    [userId],
  )
  const row = rows[0]
  return row ? mapInterviewSummary(row) : null
}

export async function latestStudyPlan(
  db: Db,
  userId: string,
): Promise<InterviewReport['studyPlan']> {
  const { rows } = await db.query<{ study_plan: InterviewReport['studyPlan'] }>(
    `select coalesce(report -> 'studyPlan', '[]'::jsonb) as study_plan
     from interviews
     where user_id = $1 and report is not null
     order by coalesce(finished_at, created_at) desc
     limit 1`,
    [userId],
  )
  return rows[0]?.study_plan ?? []
}

export async function deleteInterview(db: Db, userId: string, id: string): Promise<boolean> {
  const result = await db.query('delete from interviews where id = $1 and user_id = $2', [id, userId])
  return result.rowCount === 1
}

export async function exportInterviews(db: Db, userId: string): Promise<Interview[]> {
  const { rows } = await db.query<InterviewRow>(
    'select * from interviews where user_id = $1 order by created_at desc',
    [userId],
  )
  return rows.map(mapInterview)
}
