import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Flag,
  Info,
  Keyboard,
  Loader2,
  Lock,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Square,
  Target,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Progress } from '@/components/ui/Progress'
import { ConfirmDialog } from '@/components/ui/Modal'
import { INTERVIEWER } from '@/lib/interview-engine'
import { areaLabel, levelLabel, typeLabel } from '@/lib/constants'
import {
  getSpeechMode,
  saveSpeechMode,
  useQuestionAudio,
  useSpeechRecognition,
  useSpeechSynthesis,
} from '@/lib/speech'
import type { SpeechMode } from '@/lib/speech'
import { useApp } from '@/store/AppContext'
import { cn, formatDuration, formatShortDate, scoreTone } from '@/lib/utils'

const tips = {
  technical:
    'Estruture a resposta em conceito → aplicação → trade-offs. Um exemplo real vale mais que uma definição perfeita.',
  behavioral:
    'Use a técnica STAR: Situação, Tarefa, Ação e Resultado. Termine sempre com o resultado concreto.',
  mixed:
    'Alterne entre conceito e prática. Quando citar uma tecnologia, conte o que você fez com ela e qual foi o impacto.',
}

export function InterviewRoomPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { getInterview, loadInterview, sendAnswer, endInterview, user, resumes } = useApp()
  const interview = id ? getInterview(id) : undefined
  const [input, setInput] = useState('')
  const [pending, setPending] = useState(false)
  const [optimistic, setOptimistic] = useState<string | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [confirmEnd, setConfirmEnd] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [generationStep, setGenerationStep] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const isCompleted = interview?.status === 'completed'
  const total = interview?.plan.length ?? 0
  const answered = interview?.evaluations.length ?? 0
  const currentNumber = Math.min((interview?.currentIndex ?? 0) + 1, total)
  const resume = resumes.find((item) => item.id === interview?.resumeId)
  const [mode, setMode] = useState<SpeechMode>(() => getSpeechMode())
  const spokenQuestionRef = useRef<string | null>(null)

  const appendTranscript = useCallback((text: string) => {
    setInput((previous) => {
      const current = previous.trim()
      return current ? `${current} ${text}` : text
    })
    requestAnimationFrame(() => textareaRef.current?.focus())
  }, [])

  const speech = useSpeechSynthesis('pt-BR')
  const recognition = useSpeechRecognition({ onTranscript: appendTranscript })
  const fallbackSpeech = useCallback(
    (text: string) => {
      if (!speech.supported) return false
      speech.speak(text)
      return true
    },
    [speech.supported, speech.speak],
  )
  const questionAudio = useQuestionAudio({ interviewId: interview?.id, fallback: fallbackSpeech })

  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return
    textarea.style.height = 'auto'
    textarea.style.height = `${Math.min(textarea.scrollHeight, 140)}px`
  }, [input])

  useEffect(() => {
    if (mode !== 'voice' || isCompleted || pending) return
    const question = interview?.currentQuestion?.text
    if (!question || spokenQuestionRef.current === question) return
    spokenQuestionRef.current = question
    void questionAudio.speak(question)
  }, [isCompleted, interview?.currentQuestion?.text, mode, pending, questionAudio.speak])

  useEffect(() => {
    if (!interview || interview.status !== 'in_progress') return
    const timer = setInterval(() => setElapsed((value) => value + 1), 1000)
    return () => clearInterval(timer)
  }, [interview?.id, interview?.status])

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [interview?.messages.length, pending, optimistic])

  useEffect(() => {
    if (!id) return
    if (!interview || interview.plan.length === 0) {
      void loadInterview(id)
    }
  }, [id, interview, loadInterview])

  useEffect(() => {
    if (!generating) return
    setGenerationStep(0)
    const timer = setInterval(() => setGenerationStep((step) => Math.min(step + 1, 3)), 550)
    return () => clearInterval(timer)
  }, [generating])

  const topics = useMemo(() => {
    if (!interview) return []
    const unique = new Map<string, { topic: string; type: string }>()
    interview.plan.forEach((question) => unique.set(question.topic, { topic: question.topic, type: question.type }))
    return [...unique.values()]
  }, [interview])

  if (!interview) {
    return (
      <Card>
        <EmptyState
          icon={FileText}
          title="Entrevista não encontrada"
          description="Ela pode ter sido removida do histórico. Inicie uma nova simulação para continuar treinando."
          action={
            <Link to="/interviews/new" className="text-[13px] font-medium text-brand-soft hover:text-white">
              Iniciar nova entrevista →
            </Link>
          }
        />
      </Card>
    )
  }

  const changeMode = (next: SpeechMode) => {
    if (next === mode) return
    setMode(next)
    saveSpeechMode(next)
    if (next === 'text') {
      recognition.abort()
      recognition.clearError()
      speech.cancel()
      questionAudio.stop()
      return
    }
    const question = interview.currentQuestion?.text
    if (question) {
      spokenQuestionRef.current = question
      void questionAudio.speak(question)
    }
  }

  const toggleListening = () => {
    if (!recognition.listening) {
      speech.cancel()
      questionAudio.stop()
    }
    recognition.toggle()
  }

  const sessionStatus = isCompleted
    ? 'Sessão encerrada'
    : pending
      ? 'Analisando sua resposta…'
      : questionAudio.loading
        ? 'Preparando a voz da Ava…'
        : questionAudio.speaking || speech.speaking
          ? 'Ava está falando…'
          : recognition.listening
            ? 'Ouvindo sua resposta…'
            : 'Online · pergunta ativa'

  const finish = async () => {
    if (isCompleted) {
      navigate(`/interviews/${interview.id}/report`)
      return
    }
    setConfirmEnd(false)
    setGenerating(true)
    const ok = await endInterview(interview.id)
    if (!ok) {
      setGenerating(false)
      return
    }
    navigate(`/interviews/${interview.id}/report`)
  }

  const submit = async () => {
    const text = input.trim()
    if (!text || pending || isCompleted) return
    recognition.abort()
    speech.cancel()
    questionAudio.stop()
    setInput('')
    setOptimistic(text)
    setPending(true)
    if (textareaRef.current) textareaRef.current.style.height = 'auto'
    await sendAnswer(interview.id, text)
    setOptimistic(null)
    setPending(false)
  }

  const currentTopic = interview.currentQuestion?.topic
  const isQuestionSpeaking = questionAudio.speaking || speech.speaking
  const generationSteps = [
    'Consolidando suas respostas',
    'Cruzando evidências com o currículo',
    'Calculando notas por competência',
    'Montando recomendações de estudo',
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/"
            className="flex size-9 items-center justify-center rounded-lg border border-line text-muted transition hover:bg-white/5 hover:text-white"
            aria-label="Voltar para o dashboard"
          >
            <ArrowRight className="size-4 rotate-180" />
          </Link>
          <div>
            <h1 className="font-display text-lg font-semibold tracking-tight text-white">
              {interview.jobTitle}
            </h1>
            <p className="text-[11.5px] text-muted">
              {areaLabel(interview.area)} · {levelLabel(interview.level)} · {typeLabel(interview.type)} ·{' '}
              {interview.duration} min
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-lg border border-line bg-white/[0.03] px-2.5 py-1.5 font-mono text-[11.5px] text-slate-300">
            <Clock className="size-3.5 text-muted" />
            {isCompleted ? 'Encerrada' : formatDuration(elapsed)}
          </span>
          {isCompleted ? (
            <Link
              to={`/interviews/${interview.id}/report`}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand to-cyan-700 px-3.5 text-[12.5px] font-medium text-white shadow-lg shadow-brand/20 transition hover:brightness-110"
            >
              Ver relatório <ArrowRight className="size-3.5" />
            </Link>
          ) : (
            <Button variant="danger" size="sm" onClick={() => setConfirmEnd(true)}>
              <Square className="size-3 fill-current" /> Encerrar
            </Button>
          )}
        </div>
      </div>

      {isCompleted && (
        <div className="anim-in flex flex-col gap-3 rounded-2xl border border-ok/25 bg-gradient-to-r from-ok/[0.08] to-transparent p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl border border-ok/25 bg-ok/10 text-ok">
              <CheckCircle2 className="size-5" />
            </span>
            <div>
              <p className="text-[13.5px] font-semibold text-slate-100">Entrevista concluída</p>
              <p className="text-[11.5px] text-muted">
                {answered} {answered === 1 ? 'resposta avaliada' : 'respostas avaliadas'} · {formatShortDate(interview.finishedAt ?? interview.startedAt)}
              </p>
            </div>
          </div>
          {interview.report && (
            <div className="flex items-center gap-2">
              <Badge tone="ok">{scoreTone(interview.report.overall).label}</Badge>
              <span className="font-display text-xl font-semibold text-white">{interview.report.overall} pts</span>
              <Link
                to={`/interviews/${interview.id}/report`}
                className="ml-1 inline-flex items-center gap-1 text-[12px] font-medium text-brand-soft hover:text-white"
              >
                Abrir relatório <ArrowRight className="size-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_300px]">
        <Card className="flex h-[calc(100dvh-240px)] min-h-[480px] flex-col overflow-hidden p-0">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <Avatar name={INTERVIEWER.name} gradient={1} />
                <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-surface bg-ok" />
              </div>
              <div>
                <p className="text-[12.5px] font-semibold text-slate-100">
                  {INTERVIEWER.name} <span className="font-normal text-muted">· {INTERVIEWER.role}</span>
                </p>
                <p className="flex items-center gap-1.5 text-[10.5px] text-muted">
                  <span className={cn('size-1.5 rounded-full', isCompleted ? 'bg-muted' : 'bg-ok animate-pulse-soft')} />
                  {sessionStatus}
                </p>
              </div>
            </div>
            <div className="hidden items-center gap-2 sm:flex">
              <Badge tone={isCompleted ? 'neutral' : 'ok'} dot>
                {isCompleted ? 'Concluída' : 'Em andamento'}
              </Badge>
              <span className="rounded-full border border-line bg-white/[0.03] px-2.5 py-0.5 text-[10.5px] text-muted">
                {Math.min(currentNumber, total)}/{total}
              </span>
            </div>
          </div>

          <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-5">
            {interview.messages.map((message) => (
              <ChatBubble key={message.id} role={message.role} text={message.text} at={message.at} userName={user.name} />
            ))}
            {optimistic && <ChatBubble role="candidate" text={optimistic} at={new Date().toISOString()} userName={user.name} />}
            {pending && (
              <div className="flex items-start gap-2.5">
                <Avatar name={INTERVIEWER.name} size="sm" gradient={1} className="mt-0.5 size-7 text-[9px]" />
                <div className="rounded-2xl rounded-tl-md border border-line bg-white/[0.04] px-3.5 py-3">
                  <div className="flex items-center gap-1">
                    {[0, 1, 2].map((i) => (
                      <span
                        key={i}
                        className="typing-dot size-1.5 rounded-full bg-brand-soft"
                        style={{ animationDelay: `${i * 0.16}s` }}
                      />
                    ))}
                  </div>
                  <p className="mt-1.5 text-[10px] text-muted">Ava está analisando sua resposta…</p>
                </div>
              </div>
            )}
            {!isCompleted && interview.currentQuestion && !pending && (
              <div className="flex items-center justify-center pt-1">
                <Badge tone="brand" className="text-[10px]">
                  <Sparkles className="size-3" /> Pergunta adaptativa · {currentTopic}
                </Badge>
              </div>
            )}
          </div>

          <div className="border-t border-line bg-surface/60 p-3 sm:p-4">
            {isCompleted ? (
              <div className="flex flex-col items-center justify-between gap-2 rounded-xl border border-line bg-white/[0.02] px-4 py-3 sm:flex-row">
                <p className="flex items-center gap-2 text-[11.5px] text-muted">
                  <Lock className="size-3.5" /> Esta entrevista foi encerrada. O histórico está disponível no relatório.
                </p>
                <Link
                  to={`/interviews/${interview.id}/report`}
                  className="flex items-center gap-1 text-[12px] font-medium text-brand-soft hover:text-white"
                >
                  Ver avaliação <ArrowRight className="size-3.5" />
                </Link>
              </div>
            ) : (
              <>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <div
                    className="inline-flex items-center rounded-lg border border-line bg-surface-2/60 p-0.5"
                    role="group"
                    aria-label="Modo de resposta"
                  >
                    <button
                      type="button"
                      onClick={() => changeMode('voice')}
                      aria-pressed={mode === 'voice'}
                      className={cn(
                        'flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition',
                        mode === 'voice' ? 'bg-brand/15 text-brand-soft' : 'text-muted hover:text-slate-300',
                      )}
                    >
                      <Mic className="size-3.5" /> Voz
                    </button>
                    <button
                      type="button"
                      onClick={() => changeMode('text')}
                      aria-pressed={mode === 'text'}
                      className={cn(
                        'flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition',
                        mode === 'text' ? 'bg-brand/15 text-brand-soft' : 'text-muted hover:text-slate-300',
                      )}
                    >
                      <Keyboard className="size-3.5" /> Texto
                    </button>
                  </div>
                  {mode === 'voice' && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isQuestionSpeaking) {
                          questionAudio.stop()
                          speech.cancel()
                          return
                        }
                        const question = interview.currentQuestion?.text
                        if (question) void questionAudio.speak(question)
                      }}
                      disabled={!interview.currentQuestion || pending || questionAudio.loading}
                      className="flex items-center gap-1.5 rounded-lg border border-line bg-white/[0.02] px-2.5 py-1.5 text-[10.5px] font-medium text-muted transition hover:border-brand/30 hover:text-slate-200 disabled:opacity-40"
                    >
                      {questionAudio.loading ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : isQuestionSpeaking ? (
                        <VolumeX className="size-3.5" />
                      ) : (
                        <Volume2 className="size-3.5" />
                      )}
                      {questionAudio.loading
                        ? 'Preparando…'
                        : isQuestionSpeaking
                          ? 'Parar leitura'
                          : 'Ouvir pergunta'}
                    </button>
                  )}
                </div>

                {recognition.listening && (
                  <div
                    className="mb-2 flex items-center gap-2 rounded-lg border border-rose-500/25 bg-rose-500/[0.06] px-3 py-2 text-[11px] text-rose-200"
                    aria-live="polite"
                  >
                    <span className="relative flex size-2">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-rose-400/60" />
                      <span className="relative inline-flex size-2 rounded-full bg-rose-400" />
                    </span>
                    Ouvindo… fale naturalmente. Clique no microfone para parar.
                  </div>
                )}

                {recognition.error && (
                  <div
                    className="mb-2 flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/[0.06] px-3 py-2 text-[10.5px] leading-relaxed text-amber-200"
                    role="alert"
                  >
                    <Info className="mt-0.5 size-3.5 shrink-0" /> {recognition.error}
                  </div>
                )}

                {questionAudio.error && (
                  <div
                    className="mb-2 flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/[0.06] px-3 py-2 text-[10.5px] leading-relaxed text-amber-200"
                    role="alert"
                  >
                    <Info className="mt-0.5 size-3.5 shrink-0" /> {questionAudio.error}
                  </div>
                )}

                {mode === 'voice' && !recognition.supported && (
                  <p className="mb-2 text-[10px] leading-relaxed text-muted">
                    Ditado por voz indisponível neste navegador. Você pode ouvir as perguntas e responder por texto.
                  </p>
                )}

                <div className="flex items-end gap-2 rounded-xl border border-line bg-surface-2/70 p-2 focus-within:border-brand/50">
                  <textarea
                    ref={textareaRef}
                    rows={1}
                    value={input}
                    disabled={pending}
                    onChange={(event) => setInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault()
                        submit()
                      }
                    }}
                    placeholder={mode === 'voice' ? 'Fale ou escreva sua resposta…' : 'Escreva sua resposta com calma…'}
                    className="max-h-[140px] min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 text-[13px] leading-relaxed text-slate-100 placeholder:text-muted/50 outline-none disabled:opacity-60"
                  />
                  {mode === 'voice' && (
                    <button
                      type="button"
                      onClick={toggleListening}
                      disabled={pending || !recognition.supported}
                      aria-label={recognition.listening ? 'Parar de ouvir' : 'Responder falando'}
                      aria-pressed={recognition.listening}
                      title={recognition.supported ? undefined : 'Seu navegador não suporta ditado por voz'}
                      className={cn(
                        'flex size-9 shrink-0 items-center justify-center rounded-lg border transition disabled:opacity-40',
                        recognition.listening
                          ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                          : 'border-line bg-white/[0.03] text-muted hover:border-brand/40 hover:text-brand-soft',
                      )}
                    >
                      {recognition.listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
                    </button>
                  )}
                  <button
                    onClick={submit}
                    disabled={pending || input.trim().length < 3}
                    className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand to-cyan-700 text-white shadow-lg shadow-brand/20 transition hover:brightness-110 disabled:opacity-40"
                    aria-label="Enviar resposta"
                  >
                    {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
                  </button>
                </div>
                <div className="mt-1.5 flex items-center justify-between px-1">
                  <p className="text-[10px] text-muted/60">
                    {mode === 'voice' && recognition.supported ? (
                      <>
                        Clique no microfone para falar · <span className="kbd">Enter</span> envia
                      </>
                    ) : (
                      <>
                        <span className="kbd">Enter</span> envia · <span className="kbd">Shift + Enter</span> quebra linha
                      </>
                    )}
                  </p>
                  <p className="text-[10px] text-muted/50">{input.length} caracteres</p>
                </div>
              </>
            )}
          </div>
        </Card>

        <div className="space-y-3">
          <Card className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted/70">Progresso</p>
              <span className="font-display text-[12px] font-semibold text-brand-soft">
                {Math.min(currentNumber, total)}/{total}
              </span>
            </div>
            <Progress value={(Math.min(currentNumber, total) / Math.max(total, 1)) * 100} className="mt-2.5" />
            <p className="mt-2 text-[10.5px] text-muted">
              {answered} {answered === 1 ? 'resposta avaliada' : 'respostas avaliadas'} · progresso salvo automaticamente
            </p>
            <div className="mt-3.5 space-y-1.5">
              {topics.slice(0, 6).map((topic) => {
                const evaluated = interview.evaluations.some((evaluation) => evaluation.topic === topic.topic)
                const active = topic.topic === currentTopic && !isCompleted
                return (
                  <div key={topic.topic} className="flex items-center gap-2">
                    <span
                      className={cn(
                        'flex size-4 shrink-0 items-center justify-center rounded-full border',
                        evaluated
                          ? 'border-ok/30 bg-ok/10 text-ok'
                          : active
                            ? 'border-brand/40 bg-brand/15 text-brand-soft'
                            : 'border-line bg-white/[0.02] text-muted/40',
                      )}
                    >
                      {evaluated ? <Check className="size-2.5" strokeWidth={3} /> : <span className="size-1 rounded-full bg-current" />}
                    </span>
                    <span
                      className={cn(
                        'truncate text-[11px]',
                        evaluated ? 'text-slate-300' : active ? 'font-medium text-white' : 'text-muted/60',
                      )}
                    >
                      {topic.topic}
                    </span>
                    {active && <span className="ml-auto text-[9px] uppercase tracking-wider text-brand-soft">atual</span>}
                  </div>
                )
              })}
            </div>
          </Card>

          <Card className="border-accent/15 bg-accent/[0.03] p-4">
            <div className="flex items-center gap-1.5">
              <Sparkles className="size-3.5 text-cyan-300" />
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-cyan-200/80">
                Dica da Ava
              </p>
            </div>
            <p className="mt-2 text-[11.5px] leading-relaxed text-slate-300/85">{tips[interview.type]}</p>
          </Card>

          <Card className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted/70">Contexto</p>
            <div className="mt-2.5 space-y-2">
              <div className="flex items-start gap-2">
                <Target className="mt-0.5 size-3.5 shrink-0 text-brand-soft" />
                <p className="text-[11px] leading-relaxed text-slate-300">{interview.jobTitle}</p>
              </div>
              <div className="flex items-start gap-2">
                <FileText className="mt-0.5 size-3.5 shrink-0 text-muted" />
                <p className="truncate text-[11px] text-muted">{resume?.filename ?? 'Sem currículo vinculado'}</p>
              </div>
            </div>
            {interview.jobDescription && (
              <p className="mt-2.5 line-clamp-3 rounded-lg border border-line bg-white/[0.02] p-2.5 text-[10.5px] leading-relaxed text-muted">
                {interview.jobDescription}
              </p>
            )}
          </Card>

          <Card className="p-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted/70">Regras da sessão</p>
            <ul className="mt-2.5 space-y-2">
              {[
                'Uma pergunta por vez, sem pressa',
                'O roteiro se adapta às suas respostas',
                'Progresso salvo automaticamente',
              ].map((rule) => (
                <li key={rule} className="flex gap-2 text-[10.5px] leading-relaxed text-muted">
                  <Check className="mt-0.5 size-3 shrink-0 text-ok" /> {rule}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={confirmEnd}
        onClose={() => setConfirmEnd(false)}
        onConfirm={finish}
        title="Encerrar a entrevista agora?"
        description={`Você respondeu ${answered} de ${total} perguntas. O relatório será gerado com o que já foi avaliado.`}
        confirmLabel="Encerrar e avaliar"
      />

      {generating && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center bg-canvas/90 p-6 backdrop-blur-md">
          <div className="anim-scale w-full max-w-md rounded-2xl border border-line-strong bg-surface-2 p-6 shadow-2xl shadow-black/60">
            <div className="flex items-center gap-3">
              <span className="relative flex size-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand/25 to-cyan-800/15 text-brand-soft">
                <Sparkles className="size-5" />
                <span className="absolute inset-0 animate-ping rounded-xl border border-brand/30" />
              </span>
              <div>
                <p className="font-display text-[15px] font-semibold text-white">Gerando seu relatório</p>
                <p className="text-[11px] text-muted">A IA está consolidando as evidências da entrevista.</p>
              </div>
            </div>
            <div className="mt-5 space-y-2.5">
              {generationSteps.map((step, index) => {
                const done = index < generationStep
                const active = index === generationStep
                return (
                  <div key={step} className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        'flex size-5 items-center justify-center rounded-full border',
                        done
                          ? 'border-ok/30 bg-ok/10 text-ok'
                          : active
                            ? 'border-brand/40 bg-brand/10 text-brand-soft'
                            : 'border-line text-muted/40',
                      )}
                    >
                      {done ? (
                        <Check className="size-2.5" strokeWidth={3} />
                      ) : active ? (
                        <Loader2 className="size-2.5 animate-spin" />
                      ) : (
                        <span className="size-1 rounded-full bg-current" />
                      )}
                    </span>
                    <span className={cn('text-[11.5px]', done ? 'text-slate-300' : active ? 'text-white' : 'text-muted/50')}>
                      {step}
                    </span>
                  </div>
                )
              })}
            </div>
            <div className="mt-5 flex items-center gap-2 rounded-lg border border-line bg-white/[0.02] px-3 py-2 text-[10px] text-muted">
              <Lock className="size-3" /> Isso leva só alguns segundos.
            </div>
          </div>
        </div>
      )}

      <p className="px-1 text-center text-[10px] leading-relaxed text-muted/50">
        <Flag className="mr-1 inline size-3" />
        Suas respostas são usadas apenas para gerar o feedback desta simulação.
      </p>
    </div>
  )
}

function ChatBubble({
  role,
  text,
  at,
  userName,
}: {
  role: 'interviewer' | 'candidate' | 'system'
  text: string
  at: string
  userName: string
}) {
  const isInterviewer = role === 'interviewer'
  if (role === 'system') {
    return (
      <p className="mx-auto w-fit rounded-full border border-line bg-white/[0.03] px-3 py-1 text-[10px] text-muted">
        {text}
      </p>
    )
  }

  return (
    <div className={cn('flex items-start gap-2.5', !isInterviewer && 'flex-row-reverse')}>
      <Avatar
        name={isInterviewer ? INTERVIEWER.name : userName}
        size="sm"
        gradient={isInterviewer ? 1 : 0}
        className="mt-0.5 size-7 text-[9px]"
      />
      <div className={cn('max-w-[85%] sm:max-w-[78%]', !isInterviewer && 'flex flex-col items-end')}>
        <p className={cn('mb-1 px-1 text-[10px] text-muted/70', !isInterviewer && 'text-right')}>
          {isInterviewer ? INTERVIEWER.name : 'Você'} ·{' '}
          {new Date(at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
        </p>
        <div
          className={cn(
            'whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed',
            isInterviewer
              ? 'rounded-tl-md border border-line bg-white/[0.04] text-slate-300'
              : 'rounded-tr-md bg-gradient-to-br from-brand/85 to-cyan-800/85 text-white shadow-lg shadow-brand/10',
          )}
        >
          {text}
        </div>
      </div>
    </div>
  )
}
