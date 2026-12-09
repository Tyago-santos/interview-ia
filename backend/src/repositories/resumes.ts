import type { Db } from '../db/index.js'
import { toIso } from '../lib/http.js'
import type { Resume, ResumeAnalysis, ResumeStatus } from '../types.js'

export interface ResumeRow {
  [key: string]: unknown
  id: string
  user_id: string
  filename: string
  size_kb: number
  storage_path: string
  status: ResumeStatus
  is_primary: boolean
  analysis: ResumeAnalysis | null
  error: string | null
  created_at: Date | string
  updated_at: Date | string
}

export function mapResume(row: ResumeRow): Resume {
  return {
    id: row.id,
    filename: row.filename,
    sizeKb: row.size_kb,
    createdAt: toIso(row.created_at) ?? new Date().toISOString(),
    status: row.status,
    isPrimary: row.is_primary,
    analysis: row.analysis ?? undefined,
    error: row.error ?? undefined,
  }
}

export async function createResume(
  db: Db,
  input: {
    userId: string
    filename: string
    sizeKb: number
    storagePath: string
    status: ResumeStatus
    isPrimary: boolean
  },
): Promise<ResumeRow> {
  const { rows } = await db.query<ResumeRow>(
    `insert into resumes (user_id, filename, size_kb, storage_path, status, is_primary)
     values ($1, $2, $3, $4, $5, $6)
     returning *`,
    [input.userId, input.filename, input.sizeKb, input.storagePath, input.status, input.isPrimary],
  )
  const row = rows[0]
  if (!row) throw new Error('Falha ao criar currículo')
  return row
}

export async function listResumes(db: Db, userId: string): Promise<ResumeRow[]> {
  const { rows } = await db.query<ResumeRow>(
    'select * from resumes where user_id = $1 order by is_primary desc, created_at desc',
    [userId],
  )
  return rows
}

export async function findResume(db: Db, userId: string, id: string): Promise<ResumeRow | null> {
  const { rows } = await db.query<ResumeRow>('select * from resumes where id = $1 and user_id = $2', [id, userId])
  return rows[0] ?? null
}

export async function findPrimaryResume(db: Db, userId: string): Promise<ResumeRow | null> {
  const { rows } = await db.query<ResumeRow>(
    'select * from resumes where user_id = $1 and is_primary and status = $2',
    [userId, 'processed'],
  )
  return rows[0] ?? null
}

export async function countResumes(db: Db, userId: string): Promise<number> {
  const { rows } = await db.query<{ count: string }>('select count(*)::text as count from resumes where user_id = $1', [
    userId,
  ])
  return Number(rows[0]?.count ?? 0)
}

export async function updateResumeAnalysis(
  db: Db,
  id: string,
  data: { analysis?: ResumeAnalysis; error?: string },
): Promise<ResumeRow | null> {
  const status: ResumeStatus = data.analysis ? 'processed' : 'failed'
  const { rows } = await db.query<ResumeRow>(
    `update resumes
       set status = $2, analysis = $3, error = $4, updated_at = now()
     where id = $1
     returning *`,
    [id, status, data.analysis ?? null, data.error?.slice(0, 1000) ?? null],
  )
  return rows[0] ?? null
}

export async function setPrimaryResume(db: Db, userId: string, id: string): Promise<ResumeRow | null> {
  return db.tx(async (client) => {
    const current = await client.query<ResumeRow>(
      'select * from resumes where id = $1 and user_id = $2 for update',
      [id, userId],
    )
    if (!current.rows[0]) return null

    await client.query('update resumes set is_primary = false, updated_at = now() where user_id = $1 and is_primary', [
      userId,
    ])
    const { rows } = await client.query<ResumeRow>(
      'update resumes set is_primary = true, updated_at = now() where id = $1 returning *',
      [id],
    )
    return rows[0] ?? null
  })
}

export async function deleteResume(db: Db, userId: string, id: string): Promise<ResumeRow | null> {
  const { rows } = await db.query<ResumeRow>('delete from resumes where id = $1 and user_id = $2 returning *', [
    id,
    userId,
  ])
  const removed = rows[0]
  if (removed?.is_primary) {
    await db.query(
      `update resumes set is_primary = true, updated_at = now()
       where id = (
         select id from resumes where user_id = $1 and status = 'processed'
         order by created_at desc limit 1
       )`,
      [userId],
    )
  }
  return removed ?? null
}
