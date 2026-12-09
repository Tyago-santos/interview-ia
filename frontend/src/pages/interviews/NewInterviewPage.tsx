import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BrainCircuit,
  BriefcaseBusiness,
  Calculator,
  Check,
  Clock,
  FileText,
  Keyboard,
  Layers,
  Lightbulb,
  Loader2,
  Mic,
  MonitorSmartphone,
  Server,
  Shapes,
  Sparkles,
  Target,
  Wand2,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button, buttonStyles } from '@/components/ui/Button'
import { Field, Input, Textarea } from '@/components/ui/Form'
import { Progress } from '@/components/ui/Progress'
import { useApp } from '@/store/AppContext'
import {
  AREAS,
  DURATIONS,
  LEVELS,
  QUESTIONS_BY_DURATION,
  TYPES,
  areaLabel,
  levelLabel,
  typeLabel,
} from '@/lib/constants'
import { getSpeechMode, saveSpeechMode } from '@/lib/speech'
import type { SpeechMode } from '@/lib/speech'
import type { AreaKey, Duration, InterviewConfig, InterviewType, LevelKey } from '@/types'
import { cn } from '@/lib/utils'

const areaIcons = {
  fullstack: Layers,
  backend: Server,
  frontend: MonitorSmartphone,
  data: BarChart3,
  ai: BrainCircuit,
  admin: BriefcaseBusiness,
  accounting: Calculator,
  other: Shapes,
}

const stepLabels = ['Área', 'Nível', 'Formato', 'Vaga']

export function NewInterviewPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { resumes, createInterview, toast } = useApp()
  const primary = resumes.find((resume) => resume.id === searchParams.get('resumeId')) ?? resumes.find((r) => r.isPrimary) ?? resumes[0]

  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [speechMode, setSpeechModeState] = useState<SpeechMode>(() => getSpeechMode())
  const [config, setConfig] = useState<InterviewConfig>({
    area: 'fullstack',
    level: 'junior',
    type: 'mixed',
    duration: 20,
    jobTitle: '',
    jobDescription: '',
    resumeId: primary?.id,
  })

  const patch = (value: Partial<InterviewConfig>) => setConfig((prev) => ({ ...prev, ...value }))
  const chooseSpeechMode = (next: SpeechMode) => {
    setSpeechModeState(next)
    saveSpeechMode(next)
  }
  const totalQuestions = QUESTIONS_BY_DURATION[config.duration]
  const selectedResume = resumes.find((resume) => resume.id === config.resumeId)

  const start = async () => {
    setLoading(true)
    try {
      const id = await createInterview(config)
      navigate(`/interviews/${id}/room`)
    } catch (error) {
      setLoading(false)
      toast({
        title: 'Não foi possível iniciar a entrevista',
        description: error instanceof Error ? error.message : 'Tente novamente.',
        tone: 'error',
      })
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Nova simulação"
        title="Configurar entrevista"
        description="A IA combina seu currículo, o nível e a vaga para montar uma entrevista adaptativa."
        actions={
          <Link to="/" className={buttonStyles('ghost', 'sm')}>
            <ArrowLeft className="size-3.5" /> Voltar
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_360px]">
        <Card className="overflow-hidden p-0">
          <div className="border-b border-line px-5 py-4 sm:px-7">
            <div className="flex items-center gap-1.5 sm:gap-3">
              {stepLabels.map((label, index) => (
                <div key={label} className="flex flex-1 items-center gap-1.5 sm:gap-3">
                  <button
                    onClick={() => index < step && setStep(index)}
                    disabled={index > step}
                    className={cn(
                      'flex items-center gap-2 rounded-full py-1 pl-1 pr-2 text-[11px] font-medium transition sm:pr-3',
                      index === step
                        ? 'bg-brand/15 text-brand-soft'
                        : index < step
                          ? 'text-slate-300 hover:bg-white/[0.04]'
                          : 'text-muted/50',
                    )}
                  >
                    <span
                      className={cn(
                        'flex size-5 items-center justify-center rounded-full border text-[10px]',
                        index === step && 'border-brand/50 bg-brand/20 text-white',
                        index < step && 'border-ok/40 bg-ok/15 text-ok',
                        index > step && 'border-line text-muted/60',
                      )}
                    >
                      {index < step ? <Check className="size-2.5" strokeWidth={3} /> : index + 1}
                    </span>
                    <span className="hidden sm:inline">{label}</span>
                  </button>
                  {index < stepLabels.length - 1 && (
                    <span className={cn('h-px flex-1 rounded-full', index < step ? 'bg-ok/30' : 'bg-line')} />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 sm:p-7">
            {step === 0 && (
              <div key="step-area" className="anim-in">
                <h2 className="font-display text-lg font-semibold tracking-tight text-white">
                  Qual área você quer praticar?
                </h2>
                <p className="mt-1 text-[12.5px] text-muted">
                  As perguntas mudam conforme a área e as competências do seu currículo.
                </p>
                <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {AREAS.map((area) => {
                    const Icon = areaIcons[area.key as keyof typeof areaIcons]
                    const active = config.area === area.key
                    return (
                      <button
                        key={area.key}
                        onClick={() => patch({ area: area.key as AreaKey })}
                        className={cn(
                          'group relative flex items-center gap-3 rounded-xl border p-3.5 text-left transition',
                          active
                            ? 'border-brand/50 bg-brand/[0.09] shadow-[0_0_0_1px_rgba(13,148,136,0.2)]'
                            : 'border-line bg-white/[0.02] hover:border-line-strong hover:bg-white/[0.04]',
                        )}
                      >
                        <span
                          className={cn(
                            'flex size-9 shrink-0 items-center justify-center rounded-lg border transition',
                            active
                              ? 'border-brand/30 bg-brand/15 text-brand-soft'
                              : 'border-line bg-white/[0.04] text-muted group-hover:text-slate-300',
                          )}
                        >
                          <Icon className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1 text-[12.5px] font-medium text-slate-200">
                          {area.label}
                        </span>
                        {active && (
                          <span className="flex size-4 items-center justify-center rounded-full bg-brand text-white">
                            <Check className="size-2.5" strokeWidth={3} />
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {step === 1 && (
              <div key="step-level" className="anim-in">
                <h2 className="font-display text-lg font-semibold tracking-tight text-white">
                  Qual é o seu nível profissional?
                </h2>
                <p className="mt-1 text-[12.5px] text-muted">
                  Ajustamos a profundidade das perguntas e os critérios de avaliação.
                </p>
                <div className="mt-5 space-y-2.5">
                  {LEVELS.map((level) => {
                    const active = config.level === level.key
                    return (
                      <button
                        key={level.key}
                        onClick={() => patch({ level: level.key as LevelKey })}
                        className={cn(
                          'flex w-full items-center gap-3.5 rounded-xl border p-4 text-left transition',
                          active
                            ? 'border-brand/50 bg-brand/[0.09]'
                            : 'border-line bg-white/[0.02] hover:border-line-strong hover:bg-white/[0.04]',
                        )}
                      >
                        <span
                          className={cn(
                            'flex size-4 shrink-0 items-center justify-center rounded-full border',
                            active ? 'border-brand bg-brand' : 'border-white/25',
                          )}
                        >
                          {active && <span className="size-1.5 rounded-full bg-white" />}
                        </span>
                        <span className="flex-1">
                          <span className="block text-[13px] font-medium text-slate-100">{level.label}</span>
                          <span className="block text-[11px] text-muted">{level.hint}</span>
                        </span>
                        <Target className={cn('size-4', active ? 'text-brand-soft' : 'text-muted/40')} />
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {step === 2 && (
              <div key="step-format" className="anim-in">
                <h2 className="font-display text-lg font-semibold tracking-tight text-white">
                  Como deve ser a entrevista?
                </h2>
                <p className="mt-1 text-[12.5px] text-muted">Escolha o formato e a duração estimada.</p>

                <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {TYPES.map((type) => {
                    const active = config.type === type.key
                    return (
                      <button
                        key={type.key}
                        onClick={() => patch({ type: type.key as InterviewType })}
                        className={cn(
                          'rounded-xl border p-4 text-left transition',
                          active
                            ? 'border-brand/50 bg-brand/[0.09]'
                            : 'border-line bg-white/[0.02] hover:border-line-strong hover:bg-white/[0.04]',
                        )}
                      >
                        <Sparkles className={cn('size-4', active ? 'text-brand-soft' : 'text-muted/50')} />
                        <p className="mt-2.5 text-[13px] font-medium text-slate-100">{type.label}</p>
                        <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{type.hint}</p>
                      </button>
                    )
                  })}
                </div>

                <p className="mb-2.5 mt-6 text-[12px] font-medium text-slate-300">Duração estimada</p>
                <div className="grid grid-cols-3 gap-2.5">
                  {DURATIONS.map((duration) => {
                    const active = config.duration === duration.value
                    return (
                      <button
                        key={duration.value}
                        onClick={() => patch({ duration: duration.value as Duration })}
                        className={cn(
                          'flex flex-col items-center gap-1 rounded-xl border px-2 py-3.5 transition',
                          active
                            ? 'border-brand/50 bg-brand/[0.09]'
                            : 'border-line bg-white/[0.02] hover:border-line-strong hover:bg-white/[0.04]',
                        )}
                      >
                        <Clock className={cn('size-4', active ? 'text-brand-soft' : 'text-muted/50')} />
                        <span className="text-[12.5px] font-medium text-slate-100">{duration.label}</span>
                        <span className="text-[10px] text-muted">~{duration.questions} perguntas</span>
                      </button>
                    )
                  })}
                </div>

                <p className="mb-2.5 mt-6 text-[12px] font-medium text-slate-300">Como você quer responder?</p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {[
                    {
                      key: 'voice' as const,
                      icon: Mic,
                      label: 'Voz',
                      hint: 'A Ava fala as perguntas e você responde falando. Também pode digitar.',
                    },
                    {
                      key: 'text' as const,
                      icon: Keyboard,
                      label: 'Texto',
                      hint: 'Você lê as perguntas e escreve as respostas.',
                    },
                  ].map((option) => {
                    const Icon = option.icon
                    const active = speechMode === option.key
                    return (
                      <button
                        key={option.key}
                        onClick={() => chooseSpeechMode(option.key)}
                        className={cn(
                          'rounded-xl border p-4 text-left transition',
                          active
                            ? 'border-brand/50 bg-brand/[0.09]'
                            : 'border-line bg-white/[0.02] hover:border-line-strong hover:bg-white/[0.04]',
                        )}
                      >
                        <Icon className={cn('size-4', active ? 'text-brand-soft' : 'text-muted/50')} />
                        <p className="mt-2.5 text-[13px] font-medium text-slate-100">{option.label}</p>
                        <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{option.hint}</p>
                      </button>
                    )
                  })}
                </div>
                <p className="mt-2 text-[10px] text-muted/60">
                  Você pode trocar entre voz e texto a qualquer momento durante a entrevista.
                </p>

                <div className="mt-5 flex gap-2.5 rounded-xl border border-accent/20 bg-accent/[0.05] p-3.5">
                  <Lightbulb className="mt-0.5 size-4 shrink-0 text-cyan-300" />
                  <p className="text-[11.5px] leading-relaxed text-slate-300/80">
                    Entrevistas mistas equilibram técnica e comportamento — é o formato mais próximo de
                    um processo seletivo real.
                  </p>
                </div>
              </div>
            )}

            {step === 3 && (
              <div key="step-job" className="anim-in">
                <h2 className="font-display text-lg font-semibold tracking-tight text-white">
                  Para qual vaga você está se preparando?
                </h2>
                <p className="mt-1 text-[12.5px] text-muted">
                  Quanto mais contexto, mais personalizadas serão as perguntas.
                </p>

                <div className="mt-5 space-y-4">
                  <Field label="Nome da vaga" hint="Opcional, mas ajuda a IA a focar no cargo certo.">
                    <Input
                      placeholder={`Ex.: Desenvolvedor ${areaLabel(config.area)} ${levelLabel(config.level)}`}
                      value={config.jobTitle}
                      onChange={(event) => patch({ jobTitle: event.target.value })}
                    />
                  </Field>
                  <Field
                    label="Descrição da vaga"
                    hint="Cole os requisitos e responsabilidades. A IA usa isso para direcionar o roteiro."
                  >
                    <Textarea
                      className="min-h-[140px]"
                      placeholder="Ex.: Buscamos profissional com experiência em Java, Spring Boot, APIs REST, PostgreSQL e testes automatizados..."
                      value={config.jobDescription}
                      onChange={(event) => patch({ jobDescription: event.target.value })}
                    />
                  </Field>

                  <Field label="Currículo base">
                    {resumes.length > 0 ? (
                      <div className="space-y-2">
                        {resumes.slice(0, 3).map((resume) => {
                          const active = config.resumeId === resume.id
                          return (
                            <button
                              key={resume.id}
                              onClick={() => patch({ resumeId: resume.id })}
                              className={cn(
                                'flex w-full items-center gap-3 rounded-xl border p-3 text-left transition',
                                active
                                  ? 'border-brand/40 bg-brand/[0.07]'
                                  : 'border-line bg-white/[0.02] hover:border-line-strong',
                              )}
                            >
                              <FileText className={cn('size-4', active ? 'text-brand-soft' : 'text-muted')} />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[12px] font-medium text-slate-200">
                                  {resume.filename}
                                </span>
                                <span className="block text-[10.5px] text-muted">
                                  {resume.analysis?.skills.length ?? 0} competências ·{' '}
                                  {resume.isPrimary ? 'principal' : 'secundário'}
                                </span>
                              </span>
                              {active && <Check className="size-4 text-brand-soft" />}
                            </button>
                          )
                        })}
                      </div>
                    ) : (
                      <Link to="/resumes" className="text-[12px] font-medium text-brand-soft hover:text-white">
                        Enviar um currículo primeiro →
                      </Link>
                    )}
                  </Field>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-line bg-white/[0.01] px-5 py-4 sm:px-7">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => (step === 0 ? navigate('/') : setStep((s) => s - 1))}
            >
              <ArrowLeft className="size-3.5" /> {step === 0 ? 'Cancelar' : 'Voltar'}
            </Button>
            {step < 3 ? (
              <Button size="sm" onClick={() => setStep((s) => s + 1)}>
                Continuar <ArrowRight className="size-3.5" />
              </Button>
            ) : (
              <Button size="sm" onClick={start} loading={loading}>
                {loading ? 'Preparando sua entrevista…' : 'Iniciar entrevista'}
                {!loading && <Sparkles className="size-3.5" />}
              </Button>
            )}
          </div>
        </Card>

        <div className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <Card className="overflow-hidden p-0">
            <div className="border-b border-line bg-gradient-to-r from-brand/10 to-transparent px-5 py-4">
              <div className="flex items-center gap-2">
                <Wand2 className="size-4 text-brand-soft" />
                <h3 className="font-display text-[14px] font-semibold text-slate-100">Resumo da entrevista</h3>
              </div>
            </div>
            <div className="space-y-3 p-5">
              <SummaryRow label="Área" value={areaLabel(config.area)} onClick={() => setStep(0)} />
              <SummaryRow label="Nível" value={levelLabel(config.level)} onClick={() => setStep(1)} />
              <SummaryRow label="Formato" value={typeLabel(config.type)} onClick={() => setStep(2)} />
              <SummaryRow
                label="Resposta"
                value={speechMode === 'voice' ? 'Voz' : 'Texto'}
                onClick={() => setStep(2)}
              />
              <SummaryRow label="Duração" value={`${config.duration} minutos`} onClick={() => setStep(2)} />
              <SummaryRow
                label="Vaga"
                value={config.jobTitle.trim() || 'Não informada'}
                onClick={() => setStep(3)}
              />
              <SummaryRow
                label="Currículo"
                value={selectedResume?.filename ?? 'Nenhum'}
                onClick={() => setStep(3)}
              />
              <div className="pt-2">
                <div className="flex items-center justify-between text-[11px] text-muted">
                  <span>Perguntas previstas</span>
                  <span className="font-medium text-slate-200">~{totalQuestions}</span>
                </div>
                <Progress value={((step + 1) / 4) * 100} className="mt-2" />
                <p className="mt-1.5 text-[10px] text-muted/70">Etapa {step + 1} de 4</p>
              </div>
              {step === 3 && (
                <Button className="w-full" onClick={start} loading={loading}>
                  {loading ? (
                    <>
                      <Loader2 className="size-4 animate-spin" /> Preparando…
                    </>
                  ) : (
                    <>
                      Começar agora <Sparkles className="size-4" />
                    </>
                  )}
                </Button>
              )}
              <p className="text-center text-[10px] leading-relaxed text-muted/60">
                Perguntas adaptativas · contexto do currículo · feedback por resposta
              </p>
            </div>
          </Card>

          <Card className="border-brand/20 bg-brand/[0.03]">
            <div className="flex items-center gap-2">
              <BrainCircuit className="size-4 text-brand-soft" />
              <p className="text-[12.5px] font-semibold text-slate-100">Como a IA se prepara</p>
            </div>
            <ul className="mt-3 space-y-2">
              {[
                'Consulta os trechos relevantes do seu currículo',
                'Cruza competências com a descrição da vaga',
                'Define trilha por nível e formato',
                'Adapta a dificuldade durante a conversa',
              ].map((item) => (
                <li key={item} className="flex gap-2 text-[11px] leading-relaxed text-muted">
                  <Check className="mt-0.5 size-3 shrink-0 text-ok" /> {item}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  )
}

function SummaryRow({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="group flex w-full items-center justify-between gap-3 text-left">
      <span className="text-[11.5px] text-muted">{label}</span>
      <span className="max-w-[60%] truncate text-right text-[11.5px] font-medium text-slate-200 transition group-hover:text-brand-soft">
        {value}
      </span>
    </button>
  )
}
