import type { Db } from '../db/index.js'
import type { User } from '../types.js'

export interface UserRow {
  [key: string]: unknown
  id: string
  email: string
  password_hash: string
  name: string
  headline: string
  location: string
  bio: string
  phone: string | null
  linkedin: string | null
  github: string | null
  website: string | null
  skills: string[]
  created_at: Date | string
  updated_at: Date | string
}

export function mapUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    headline: row.headline,
    location: row.location,
    bio: row.bio,
    phone: row.phone ?? undefined,
    linkedin: row.linkedin ?? undefined,
    github: row.github ?? undefined,
    website: row.website ?? undefined,
    skills: row.skills ?? [],
  }
}

export async function findUserByEmail(db: Db, email: string): Promise<UserRow | null> {
  const { rows } = await db.query<UserRow>('select * from users where email = $1', [email])
  return rows[0] ?? null
}

export async function findUserById(db: Db, id: string): Promise<User | null> {
  const { rows } = await db.query<UserRow>('select * from users where id = $1', [id])
  const row = rows[0]
  return row ? mapUser(row) : null
}

export async function createUser(
  db: Db,
  input: { email: string; passwordHash: string; name: string },
): Promise<User> {
  const { rows } = await db.query<UserRow>(
    `insert into users (email, password_hash, name)
     values ($1, $2, $3)
     returning *`,
    [input.email, input.passwordHash, input.name],
  )
  const row = rows[0]
  if (!row) throw new Error('Falha ao criar usuário')
  return mapUser(row)
}

const updatableColumns: Record<string, string> = {
  name: 'name',
  headline: 'headline',
  location: 'location',
  bio: 'bio',
  phone: 'phone',
  linkedin: 'linkedin',
  github: 'github',
  website: 'website',
  skills: 'skills',
}

export type UserPatch = Partial<{
  name: string
  headline: string
  location: string
  bio: string
  phone: string | null
  linkedin: string | null
  github: string | null
  website: string | null
  skills: string[]
}>

export async function updateUser(db: Db, id: string, patch: UserPatch): Promise<User | null> {
  const sets: string[] = []
  const values: unknown[] = []

  for (const [key, column] of Object.entries(updatableColumns)) {
    const value = patch[key as keyof UserPatch]
    if (value === undefined) continue
    values.push(value)
    sets.push(`${column} = $${values.length}`)
  }

  if (sets.length === 0) return findUserById(db, id)

  values.push(id)
  const { rows } = await db.query<UserRow>(
    `update users set ${sets.join(', ')}, updated_at = now() where id = $${values.length} returning *`,
    values,
  )
  const row = rows[0]
  return row ? mapUser(row) : null
}

export async function updateUserPassword(db: Db, id: string, passwordHash: string): Promise<void> {
  await db.query('update users set password_hash = $2, updated_at = now() where id = $1', [id, passwordHash])
}

export async function deleteUser(db: Db, id: string): Promise<void> {
  await db.query('delete from users where id = $1', [id])
}
