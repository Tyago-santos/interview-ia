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

interface AppContextValue {
  user: User
  authenticated: boolean
  resumes: Resume[]
  interviews: Interview[]
  toasts: Toast[]
  login: (email: string) => void
  register: (data: { name: string; email: string }) => void
  logout: () => void
  updateUser: (patch: Partial<User>) => void
  addResume: (file: File) => { ok: boolean; error?: string; id?: string }
  deleteResume: (id: string) => void
  setPrimaryResume: (id: string) => void
  createInterview: (config: InterviewConfig) => string
  sendAnswer: (interviewId: string, text: string) => void
  endInterview: (interviewId: string) => void
  deleteInterview: (id: string) => void
  getInterview: (id: string) => Interview | undefined
  getResume: (id?: string) => Resume | undefined
  toast: (toast: Omit<Toast, 'id'>) => void
}

const AppContext = createContext<AppContextValue | null>(null)

function loadInitial(): PersistedState {
  if (typeof window === 'undefined') {
    return {
      user: {
        id: 'u-1',
        name: 'Usuário',
        email: 'usuario@email.com',
        headline: 'Desenvolvedor',
        location: 'Brasil',
        bio: '',
        skills: [],
      },
      authenticated: false,
      resumes: [],
      interviews: [],
    }
  }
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
    user: {
      id: 'u-1',
      name: 'Usuário',
      email: 'usuario@email.com',
      headline: 'Desenvolvedor',
      location: 'Brasil',
      bio: '',
      skills: [],
    },
    authenticated: false,
    resumes: [],
    interviews: [],
  }
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedState>(loadInitial)
  const [toasts, setToasts] = useState<Toast[]>([])
  const toastSeq = useRef(0)
  const toastTimers = useRef<Array<ReturnType<typeof setTimeout>>>([])

  useEffect(() => {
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

  const login = useCallback((email: string) => {
    setState((prev) => ({
      ...prev,
      authenticated: true,
      user: {
        ...prev.user,
        email: email,
        name: email.split('@')[0] || 'Usuário',
      },
    }))
  }, [])

  const register = useCallback((data: { name: string; email: string }) => {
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
  }, [])

  const logout = useCallback(() => {
    setState((prev) => ({ ...prev, authenticated: false }))
  }, [])

  const updateUser = useCallback((patch: Partial<User>) => {
    setState((prev) => ({ ...prev, user: { ...prev.user, ...patch } }))
  }, [])

  const addResume = useCallback(
    (file: File) => {
      const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
      if (!isPdf) return { ok: false, error: 'Envie um arquivo PDF válido.' }
      if (file.size > 10 * 1024 * 1024) return { ok: false, error: 'O arquivo deve ter no máximo 10 MB.' }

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

      const analysisSource = state.resumes.find((r) => r.analysis)?.analysis
      setTimeout(() => {
        setState((prev) => ({
          ...prev,
          resumes: prev.resumes.map((item) =>
            item.id === id
              ? {
                  ...item,
                  status: 'processed',
                  analysis: analysisSource
                    ? { ...analysisSource }
                    : undefined,
                }
              : item,
          ),
        }))
        toast({ title: 'Currículo analisado', description: 'A IA extraiu suas informações com sucesso.', tone: 'success' })
      }, 6500)

      return { ok: true, id }
    },
    [state.resumes, toast],
  )

  const deleteResume = useCallback(
    (id: string) => {
      setState((prev) => {
        const remaining = prev.resumes.filter((r) => r.id !== id)
        if (remaining.length > 0 && !remaining.some((r) => r.isPrimary)) remaining[0].isPrimary = true
        return { ...prev, resumes: remaining }
      })
      toast({ title: 'Currículo removido', description: 'Vetores e arquivo vinculados foram excluídos.', tone: 'info' })
    },
    [toast],
  )

  const setPrimaryResume = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        resumes: prev.resumes.map((r) => ({ ...r, isPrimary: r.id === id })),
      }))
      toast({ title: 'Currículo principal atualizado', tone: 'success' })
    },
    [toast],
  )

  const createInterview = useCallback(
    (config: InterviewConfig) => {
      const resume = state.resumes.find((r) => r.id === config.resumeId) ?? state.resumes.find((r) => r.isPrimary)
      const interview = startInterview(config, {
        userName: state.user.name,
        resume: resume?.analysis,
      })
      setState((prev) => ({ ...prev, interviews: [interview, ...prev.interviews] }))
      return interview.id
    },
    [state.resumes, state.user.name],
  )

  const sendAnswer = useCallback((interviewId: string, text: string) => {
    setState((prev) => ({
      ...prev,
      interviews: prev.interviews.map((interview) =>
        interview.id === interviewId ? answerInterview(interview, text) : interview,
      ),
    }))
  }, [])

  const endInterview = useCallback((interviewId: string) => {
    setState((prev) => ({
      ...prev,
      interviews: prev.interviews.map((interview) =>
        interview.id === interviewId && interview.status === 'in_progress'
          ? finishInterviewEarly(interview)
          : interview,
      ),
    }))
  }, [])

  const deleteInterview = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, interviews: prev.interviews.filter((i) => i.id !== id) }))
      toast({ title: 'Entrevista excluída', tone: 'info' })
    },
    [toast],
  )

  const getInterview = useCallback(
    (id: string) => state.interviews.find((i) => i.id === id),
    [state.interviews],
  )

  const getResume = useCallback(
    (id?: string) => state.resumes.find((r) => r.id === id) ?? state.resumes.find((r) => r.isPrimary),
    [state.resumes],
  )

  const value = useMemo<AppContextValue>(
    () => ({
      user: state.user,
      authenticated: state.authenticated,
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
      getResume,
      toast,
    }),
    [
      state,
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
