import { createHash, randomBytes } from 'node:crypto'
import { SignJWT, jwtVerify } from 'jose'
import type { Db } from '../db/index.js'

export interface AccessClaims {
  sub: string
  email: string
}

export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function createOpaqueToken(): string {
  return randomBytes(48).toString('base64url')
}

function secretKey(secret: string): Uint8Array {
  return new TextEncoder().encode(secret)
}

export async function signAccessToken(
  claims: AccessClaims,
  secret: string,
  ttlSeconds: number,
): Promise<string> {
  return new SignJWT({ email: claims.email })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(Math.floor(Date.now() / 1000) + ttlSeconds)
    .sign(secretKey(secret))
}

export async function verifyAccessToken(token: string, secret: string): Promise<AccessClaims> {
  const { payload } = await jwtVerify(token, secretKey(secret), { algorithms: ['HS256'] })
  if (!payload.sub || typeof payload.email !== 'string') {
    throw new Error('Token inválido')
  }
  return { sub: payload.sub, email: payload.email }
}

export async function issueRefreshToken(
  db: Db,
  userId: string,
  ttlSeconds: number,
): Promise<{ token: string; expiresAt: Date }> {
  const token = createOpaqueToken()
  const expiresAt = new Date(Date.now() + ttlSeconds * 1000)
  await db.query(
    'insert into refresh_tokens (user_id, token_hash, expires_at) values ($1, $2, $3)',
    [userId, hashToken(token), expiresAt],
  )
  return { token, expiresAt }
}

export async function consumeRefreshToken(
  db: Db,
  token: string,
): Promise<{ userId: string } | null> {
  const { rows } = await db.query<{ id: string; user_id: string; expires_at: Date; revoked_at: Date | null }>(
    'select id, user_id, expires_at, revoked_at from refresh_tokens where token_hash = $1',
    [hashToken(token)],
  )
  const record = rows[0]
  if (!record) return null
  if (record.revoked_at || new Date(record.expires_at).getTime() <= Date.now()) return null

  const revoked = await db.query(
    'update refresh_tokens set revoked_at = now() where id = $1 and revoked_at is null',
    [record.id],
  )
  if (revoked.rowCount !== 1) return null
  return { userId: record.user_id }
}

export async function revokeRefreshToken(db: Db, token: string): Promise<void> {
  await db.query('update refresh_tokens set revoked_at = now() where token_hash = $1 and revoked_at is null', [
    hashToken(token),
  ])
}

export async function revokeAllRefreshTokens(db: Db, userId: string): Promise<void> {
  await db.query('update refresh_tokens set revoked_at = now() where user_id = $1 and revoked_at is null', [
    userId,
  ])
}
