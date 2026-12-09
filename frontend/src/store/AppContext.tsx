import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { demoInterviews, demoResumes, demoUser } from '@/data/mock'
import { USE_MOCKS } from '@/lib/api'
import {
  backend,
  describeError,
  summaryToInterview,
} from '@/lib/backend'
import {
  answerInterview,
  finishInterviewEarly,
  startInterview,
} from '@/lib/interview-engine'
import type {
  Interview,
  InterviewConfig,
  Resume,
  Toast,
  User,
} from '@/types'

const STORAGE_KEY = 'interviewai.state.v2'

interface PersistedState {
  user: User
  authenticated: boolean
  resumes: Resume[]
  interviews: Interview[]
}

export interface ActionResult {
  ok: boolean
  error?: string
  id?: string
}

interface AppContextValue {
  user: User
  authenticated: boolean
  /** false enquanto a sessão real está sendo restaurada via cookie de refresh. */
  ready: boolean
  resumes: Resume[]
  interviews: Interview[]
  toasts: Toast[]
  login: (email: string, password: string) => Promise<ActionResult>
  register: (data: { name: string; email: string; password: string }) => Promise<ActionResult>
  logout: () => Promise<void>
  updateUser: (patch: Partial<User>) => Promise<ActionResult>
  addResume: (file: File) => Promise<ActionResult>
  deleteResume: (id: string) => Promise<void>
  setPrimaryResume: (id: string) => Promise<void>
  createInterview: (config: InterviewConfig) => Promise<string>
  sendAnswer: (interviewId: string, text: string) => Promise<void>
  endInterview: (interviewId: string) => Promise<boolean>
  deleteInterview: (id: string) => Promise<void>
  getInterview: (id: string) => Interview | undefined
  loadInterview: (id: string) => Promise<Interview | undefined>
  refreshResume: (id: string) => Promise<void>
  getResume: (id?: string) => Resume | undefined
  toast: (toast: Omit<Toast, 'id'>) => void
}

const AppContext = createContext<AppContextValue | null>(null)

const emptyUser: User = {
  id: '',
  name: 'Usuário',
  email: '',
  headline: '',
  location: '',
  bio: '',
  skills: [],
}

function blankState(): PersistedState {
  return {
    user: emptyUser,
    authenticated: false,
    resumes: [],
    interviews: [],
  }
}

function loadInitial(): PersistedState {
  // No modo real o estado começa vazio; a sessão é restaurada via /auth/refresh.
  if (!USE_MOCKS) return blankState()
  if (typeof window === 'undefined') return blankState()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState
      if (parsed.user && Array.isArray(parsed.resumes) && Array.isArray(parsed.interviews)) {
        return parsed
      }
    }
  } catch {
    // estado corrompido: recomeça limpo
  }
  return {
    user: demoUser,
    authenticated: false,
    resumes: demoResumes,
    interviews: demoInterviews,
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadInitial)
  const [ready, setReady] = useState(USE_MOCKS)
  const [toasts, setToasts] = useState<Toast[]>([])
  const toastSeq = useRef(0)
  const toastTimers = useRef<Array<ReturnType<typeof setTimeout>>>([])

  useEffect(() => {
    if (!USE_MOCKS) return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // storage cheio ou indisponível — a sessão continua em memória
    }
  }, [state])

  useEffect(() => () => toastTimers.current.forEach(clearTimeout), [])

  const toast = useCallback((input: Omit<Toast, 'id'>) => {
    const id = ++toastSeq.current
    setToasts((prev) => [...prev.slice(-2), { ...input, id }])
    const timer = setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4200)
    toastTimers.current.push(timer)
  }, [])

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const loadRemoteData = useCallback(async () => {
    const [resumes, summaries] = await Promise.all([
      backend.listResumes(),
      backend.listInterviews(),
    ])

    const interviews = summaries.map(summaryToInterview)
    const inProgress = interviews.filter((interview) => interview.status === 'in_progress')
    const detailed = await Promise.all(
      inProgress.map(async (interview) => {
        try {
          return await backend.getInterview(interview.id)
        } catch {
          return interview
        }
      }),
    )
    const byId = new Map(detailed.map((interview) => [interview.id, interview]))

    setState((prev) => ({
      ...prev,
      resumes,
      interviews: interviews.map((interview) => byId.get(interview.id) ?? interview),
    }))
  }, [])

  // Restaura a sessão a partir do refresh token (cookie httpOnly) no modo real.
  useEffect(() => {
    if (USE_MOCKS) return
    let cancelled = false
    void (async () => {
      try {
        const session = await backend.refresh()
        if (cancelled) return
        setState((prev) => ({ ...prev, user: session.user, authenticated: true }))
        await loadRemoteData()
      } catch {
        // sem sessão válida: segue para o login
      } finally {
        if (!cancelled) setReady(true)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [loadRemoteData])

  const login = useCallback(
    async (email: string, password: string): Promise<ActionResult> => {
      if (USE_MOCKS) {
        setState((prev) => ({
          ...prev,
          authenticated: true,
          user: { ...prev.user, email, name: email.split('@')[0] || 'Usuário' },
        }))
        return { ok: true }
      }
      try {
        const session = await backend.login(email, password)
        setState((prev) => ({ ...prev, user: session.user, authenticated: true }))
        await loadRemoteData()
        return { ok: true }
      } catch (error) {
        return { ok: false, error: describeError(error) }
      }
    },
    [loadRemoteData],
  )

  const register = useCallback(
    async (data: { name: string; email: string; password: string }): Promise<ActionResult> => {
      if (USE_MOCKS) {
        setState((prev) => ({
          ...prev,
          authenticated: true,
          user: {
            ...prev.user,
            name: data.name,
            email: data.email,
            headline: 'Complete seu perfil profissional',
            bio: '',
            skills: [],
          },
        }))
        return { ok: true }
      }
      try {
        const session = await backend.register(data)
        setState((prev) => ({
          ...prev,
          user: session.user,
          authenticated: true,
          resumes: [],
          interviews: [],
        }))
        await loadRemoteData()
        return { ok: true }
      } catch (error) {
        return { ok: false, error: describeError(error) }
      }
    },
    [loadRemoteData],
  )

  const logout = useCallback(async () => {
    if (!USE_MOCKS) {
      await backend.logout().catch(() => undefined)
    }
    setState((prev) => ({
      ...blankState(),
      user: USE_MOCKS ? prev.user : emptyUser,
    }))
  }, [])

  const updateUser = useCallback(
    async (patch: Partial<User>): Promise<ActionResult> => {
      if (USE_MOCKS) {
        setState((prev) => ({ ...prev, user: { ...prev.user, ...patch } }))
        return { ok: true }
      }
      try {
        const user = await backend.updateProfile(patch)
        setState((prev) => ({ ...prev, user }))
        return { ok: true }
      } catch (error) {
        return { ok: false, error: describeError(error) }
      }
    },
    [],
  )

  const addResume = useCallback(
    async (file: File): Promise<ActionResult> => {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
      if (!isPdf) return { ok: false, error: 'Envie um arquivo PDF válido.' }
      if (file.size > 10 * 1024 * 1024) {
        return { ok: false, error: 'O arquivo deve ter no máximo 10 MB.' }
      }

      if (!USE_MOCKS) {
        try {
          const resume = await backend.uploadResume(file, state.resumes.length > 0)
          setState((prev) => ({
            ...prev,
            resumes: [resume, ...prev.resumes.filter((item) => item.id !== resume.id)],
          }))
          if (resume.status === 'processed') {
            toast({
              title: 'Currículo analisado',
              description: 'A IA extraiu suas informações com sucesso.',
              tone: 'success',
            })
          } else if (resume.status === 'failed') {
            toast({
              title: 'Análise falhou',
              description: resume.error ?? 'Não foi possível analisar este currículo.',
              tone: 'error',
            })
          }
          return { ok: true, id: resume.id }
        } catch (error) {
          return { ok: false, error: describeError(error) }
        }
      }

      const id = `res-${Date.now()}`
      const primary = state.resumes.length === 0
      const resume: Resume = {
        id,
        filename: file.name,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
        createdAt: new Date().toISOString(),
        status: 'processing',
        isPrimary: primary,
      }
      setState((prev) => ({ ...prev, resumes: [resume, ...prev.resumes] }))

      const analysisSource = state.resumes.find((item) => item.analysis)?.analysis
      await new Promise((resolve) => setTimeout(resolve, 900))
      setState((prev) => ({
        ...prev,
        resumes: prev.resumes.map((item) =>
          item.id === id
            ? analysisSource
              ? { ...item, status: 'processed', analysis: { ...analysisSource } }
              : {
                  ...item,
                  status: 'failed',
                  error: 'Nenhuma análise de demonstração disponível.',
                }
            : item,
        ),
      }))
      if (analysisSource) {
        toast({
          title: 'Currículo analisado',
          description: 'A IA extraiu suas informações com sucesso.',
          tone: 'success',
        })
      }
      return { ok: true, id }
    },
    [state.resumes, toast],
  )

  const deleteResume = useCallback(
    async (id: string) => {
      if (!USE_MOCKS) {
        try {
          await backend.deleteResume(id)
          const resumes = await backend.listResumes()
          setState((prev) => ({ ...prev, resumes }))
          toast({
            title: 'Currículo removido',
            description: 'Arquivo e análise vinculados foram excluídos.',
            tone: 'info',
          })
        } catch (error) {
          toast({ title: 'Não foi possível remover', description: describeError(error), tone: 'error' })
        }
        return
      }
      setState((prev) => {
        const remaining = prev.resumes.filter((item) => item.id !== id)
        if (remaining.length > 0 && !remaining.some((item) => item.isPrimary)) remaining[0].isPrimary = true
        return { ...prev, resumes: remaining }
      })
      toast({ title: 'Currículo removido', description: 'Vetores e arquivo vinculados foram excluídos.', tone: 'info' })
    },
    [toast],
  )

  const setPrimaryResume = useCallback(
    async (id: string) => {
      if (!USE_MOCKS) {
        try {
          await backend.setPrimaryResume(id)
          const resumes = await backend.listResumes()
          setState((prev) => ({ ...prev, resumes }))
          toast({ title: 'Currículo principal atualizado', tone: 'success' })
        } catch (error) {
          toast({ title: 'Não foi possível atualizar', description: describeError(error), tone: 'error' })
        }
        return
      }
      setState((prev) => ({
        ...prev,
        resumes: prev.resumes.map((item) => ({ ...item, isPrimary: item.id === id })),
      }))
      toast({ title: 'Currículo principal atualizado', tone: 'success' })
    },
    [toast],
  )

  const createInterview = useCallback(
    async (config: InterviewConfig): Promise<string> => {
      if (!USE_MOCKS) {
        try {
          const interview = await backend.createInterview(config)
          setState((prev) => ({
            ...prev,
            interviews: [interview, ...prev.interviews.filter((item) => item.id !== interview.id)],
          }))
          return interview.id
        } catch (error) {
          const message = describeError(error)
          toast({ title: 'Não foi possível iniciar', description: message, tone: 'error' })
          throw new Error(message)
        }
      }

      const resume =
        state.resumes.find((item) => item.id === config.resumeId) ??
        state.resumes.find((item) => item.isPrimary)
      const interview = startInterview(config, {
        userName: state.user.name,
        resume: resume?.analysis,
      })
      setState((prev) => ({ ...prev, interviews: [interview, ...prev.interviews] }))
      return interview.id
    },
    [state.resumes, state.user.name, toast],
  )

  const sendAnswer = useCallback(
    async (interviewId: string, text: string) => {
      if (!USE_MOCKS) {
        try {
          const result = await backend.answerInterview(interviewId, text)
          setState((prev) => ({
            ...prev,
            interviews: prev.interviews.map((interview) =>
              interview.id === interviewId ? result.interview : interview,
            ),
          }))
        } catch (error) {
          toast({ title: 'Não foi possível enviar', description: describeError(error), tone: 'error' })
        }
        return
      }
      setState((prev) => ({
        ...prev,
        interviews: prev.interviews.map((interview) =>
          interview.id === interviewId ? answerInterview(interview, text) : interview,
        ),
      }))
    },
    [toast],
  )

  const endInterview = useCallback(
    async (interviewId: string): Promise<boolean> => {
      if (!USE_MOCKS) {
        try {
          const interview = await backend.finishInterview(interviewId)
          setState((prev) => ({
            ...prev,
            interviews: prev.interviews.map((item) => (item.id === interviewId ? interview : item)),
          }))
          return true
        } catch (error) {
          toast({ title: 'Não foi possível encerrar', description: describeError(error), tone: 'error' })
          return false
        }
      }
      setState((prev) => ({
        ...prev,
        interviews: prev.interviews.map((interview) =>
          interview.id === interviewId && interview.status === 'in_progress'
            ? finishInterviewEarly(interview)
            : interview,
        ),
      }))
      return true
    },
    [toast],
  )

  const deleteInterview = useCallback(
    async (id: string) => {
      if (!USE_MOCKS) {
        try {
          await backend.deleteInterview(id)
        } catch (error) {
          toast({ title: 'Não foi possível excluir', description: describeError(error), tone: 'error' })
          return
        }
      }
      setState((prev) => ({ ...prev, interviews: prev.interviews.filter((item) => item.id !== id) }))
      toast({ title: 'Entrevista excluída', tone: 'info' })
    },
    [toast],
  )

  const getInterview = useCallback(
    (id: string) => state.interviews.find((interview) => interview.id === id),
    [state.interviews],
  )

  const loadInterview = useCallback(async (id: string): Promise<Interview | undefined> => {
    if (USE_MOCKS) return state.interviews.find((interview) => interview.id === id)
    try {
      const interview = await backend.getInterview(id)
      setState((prev) => ({
        ...prev,
        interviews: prev.interviews.some((item) => item.id === id)
          ? prev.interviews.map((item) => (item.id === id ? interview : item))
          : [interview, ...prev.interviews],
      }))
      return interview
    } catch {
      return state.interviews.find((interview) => interview.id === id)
    }
  }, [state.interviews])

  const refreshResume = useCallback(async (id: string) => {
    if (USE_MOCKS) return
    try {
      const resume = await backend.getResume(id)
      setState((prev) => ({
        ...prev,
        resumes: prev.resumes.some((item) => item.id === id)
          ? prev.resumes.map((item) => (item.id === id ? resume : item))
          : [resume, ...prev.resumes],
      }))
    } catch {
      // mantém o estado atual
    }
  }, [])

  const getResume = useCallback(
    (id?: string) =>
      state.resumes.find((resume) => resume.id === id) ??
      state.resumes.find((resume) => resume.isPrimary) ??
      state.resumes[0],
    [state.resumes],
  )

  const value = useMemo<AppContextValue>(
    () => ({
      user: state.user,
      authenticated: state.authenticated,
      ready,
      resumes: state.resumes,
      interviews: state.interviews,
      toasts,
      login,
      register,
      logout,
      updateUser,
      addResume,
      deleteResume,
      setPrimaryResume,
      createInterview,
      sendAnswer,
      endInterview,
      deleteInterview,
      getInterview,
      loadInterview,
      refreshResume,
      getResume,
      toast,
    }),
    [
      state,
      ready,
      toasts,
      login,
      register,
      logout,
      updateUser,
      addResume,
      deleteResume,
      setPrimaryResume,
      createInterview,
      sendAnswer,
      endInterview,
      deleteInterview,
      getInterview,
      loadInterview,
      refreshResume,
      getResume,
      toast,
    ],
  )

  return (
    <AppContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </AppContext.Provider>
  )
}

function ToastViewport({
  toasts,
  onDismiss,
}: {
  toasts: Toast[]
  onDismiss: (id: number) => void
}) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-[100] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:left-auto sm:right-6 sm:items-end sm:px-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="anim-in pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-line-strong bg-surface-2/95 p-3.5 shadow-2xl shadow-black/50 backdrop-blur-xl"
        >
          <span
            className={`mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg ${
              toast.tone === 'error'
                ? 'bg-danger/15 text-danger'
                : toast.tone === 'info'
                  ? 'bg-accent/15 text-accent'
                  : 'bg-ok/15 text-ok'
            }`}
          >
            {toast.tone === 'error' ? (
              <AlertTriangle className="size-4" />
            ) : toast.tone === 'info' ? (
              <Info className="size-4" />
            ) : (
              <CheckCircle2 className="size-4" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-100">{toast.title}</p>
            {toast.description && (
              <p className="mt-0.5 text-xs leading-relaxed text-muted">{toast.description}</p>
            )}
          </div>
          <button
            onClick={() => onDismiss(toast.id)}
            className="rounded-md p-1 text-muted transition hover:bg-white/5 hover:text-slate-200"
            aria-label="Fechar notificação"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ))}
    </div>
  )
}

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp deve ser usado dentro de AppProvider')
  return ctx
}
