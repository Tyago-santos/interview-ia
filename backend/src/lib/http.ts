import type { ZodType } from 'zod'
import { badRequest } from './errors.js'

export function parseWith<T>(schema: ZodType<T>, value: unknown, message = 'Dados inválidos.'): T {
  const result = schema.safeParse(value)
  if (!result.success) {
    throw badRequest(message, result.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    })))
  }
  return result.data
}

export function toIso(value: Date | string | null | undefined): string | undefined {
  if (!value) return undefined
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString()
}
