export class AppError extends Error {
  readonly statusCode: number
  readonly code: string
  readonly details?: unknown

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'AppError'
    this.statusCode = statusCode
    this.code = code
    this.details = details
  }
}

export function badRequest(message: string, details?: unknown) {
  return new AppError(400, 'VALIDATION_ERROR', message, details)
}

export function unauthorized(message = 'Não autenticado.') {
  return new AppError(401, 'UNAUTHORIZED', message)
}

export function forbidden(message = 'Acesso negado.') {
  return new AppError(403, 'FORBIDDEN', message)
}

export function notFound(message = 'Recurso não encontrado.') {
  return new AppError(404, 'NOT_FOUND', message)
}

export function conflict(message: string, code = 'CONFLICT') {
  return new AppError(409, code, message)
}

export function serviceUnavailable(message: string, code = 'SERVICE_UNAVAILABLE', details?: unknown) {
  return new AppError(503, code, message, details)
}
