/**
 * Cliente HTTP para o backend principal (Node.js/Fastify) e para o serviço de IA.
 *
 * O modo de demonstração do frontend usa dados locais (ver `store/AppContext`).
 * Para conectar a API real, defina:
 *
 *   VITE_API_URL=https://interviewai-api.onrender.com
 *   VITE_AI_API_URL=https://interviewai-ai.onrender.com
 *   VITE_USE_MOCKS=false
 *
 * O frontend nunca deve chamar o serviço Python diretamente em produção: as rotas
 * /ai/* são internas e autenticadas por segredo entre serviços. Use-as apenas como
 * referência de contrato.
 */

const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''
const AI_URL = (import.meta.env.VITE_AI_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''
// Por padrão usa a API real. Mocks só quando VITE_USE_MOCKS=true (explícito),
// para evitar que dados de demonstração mascarem falhas de persistência.
export const USE_MOCKS = (import.meta.env.VITE_USE_MOCKS as string | undefined) === 'true'

let accessToken: string | null = null

export function setAccessToken(token: string | null) {
  accessToken = token
}

export class ApiError extends Error {
  status: number
  details?: unknown

  constructor(message: string, status: number, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

async function request<T>(
  base: string,
  path: string,
  options: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 30_000)

  try {
    const response = await fetch(`${base}${path}`, {
      ...options,
      credentials: 'include',
      signal: controller.signal,
      headers: {
        // Só envia Content-Type quando há body; Fastify rejeita JSON vazio.
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...(options.headers ?? {}),
      },
    })

    if (!response.ok) {
      let details: unknown
      try {
        details = await response.json()
      } catch {
        details = await response.text().catch(() => undefined)
      }
      throw new ApiError(
        response.status === 401 ? 'Sessão expirada. Entre novamente.' : 'Não foi possível concluir a requisição.',
        response.status,
        details,
      )
    }

    if (response.status === 204) return undefined as T
    return (await response.json()) as T
  } catch (error) {
    if (error instanceof ApiError) throw error
    if ((error as Error).name === 'AbortError') {
      throw new ApiError('A requisição demorou demais. Tente novamente.', 408)
    }
    throw new ApiError('Falha de conexão com o servidor.', 0, error)
  } finally {
    clearTimeout(timeout)
  }
}

export const api = {
  get: <T>(path: string, options?: RequestInit & { timeoutMs?: number }) =>
    request<T>(API_URL, path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: RequestInit & { timeoutMs?: number }) =>
    request<T>(API_URL, path, { ...options, method: 'POST', body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(API_URL, path, { method: 'PATCH', body: body ? JSON.stringify(body) : undefined }),
  delete: <T>(path: string) => request<T>(API_URL, path, { method: 'DELETE' }),
  postBlob: async (path: string, options?: { timeoutMs?: number }): Promise<Blob> => {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), options?.timeoutMs ?? 60_000)
    try {
      const response = await fetch(`${API_URL}${path}`, {
        method: 'POST',
        credentials: 'include',
        signal: controller.signal,
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
      })
      if (!response.ok) {
        let details: unknown
        try {
          details = await response.json()
        } catch {
          details = await response.text().catch(() => undefined)
        }
        throw new ApiError('Não foi possível gerar o áudio da pergunta.', response.status, details)
      }
      return await response.blob()
    } catch (error) {
      if (error instanceof ApiError) throw error
      if ((error as Error).name === 'AbortError') {
        throw new ApiError('A geração do áudio demorou demais. Tente novamente.', 408)
      }
      throw new ApiError('Falha de conexão com o servidor.', 0, error)
    } finally {
      clearTimeout(timeout)
    }
  },
  upload: async <T>(path: string, formData: FormData, timeoutMs = 30_000) => {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), timeoutMs)
    try {
      const response = await fetch(`${API_URL}${path}`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
        signal: controller.signal,
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
      })
      if (!response.ok) {
        let details: unknown
        try {
          details = await response.json()
        } catch {
          details = await response.text().catch(() => undefined)
        }
        throw new ApiError('Falha no upload do arquivo.', response.status, details)
      }
      return (await response.json()) as T
    } catch (error) {
      if (error instanceof ApiError) throw error
      if ((error as Error).name === 'AbortError') {
        throw new ApiError('O envio demorou demais. Tente novamente.', 408)
      }
      throw new ApiError('Falha de conexão com o servidor.', 0, error)
    } finally {
      clearTimeout(timeout)
    }
  },
}

/** Contrato interno Node → Python (não chamar do navegador). */
export const internalAiApi = {
  startInterview: (payload: unknown) =>
    request(AI_URL, '/ai/interviews/start', {
      method: 'POST',
      body: JSON.stringify(payload),
      timeoutMs: 45_000,
    }),
  answer: (payload: unknown) =>
    request(AI_URL, '/ai/interviews/answer', {
      method: 'POST',
      body: JSON.stringify(payload),
      timeoutMs: 45_000,
    }),
}
