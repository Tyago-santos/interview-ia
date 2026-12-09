import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  BrainCircuit,
  Briefcase,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  Download,
  FileText,
  FolderGit2,
  Globe2,
  GraduationCap,
  HeartHandshake,
  Loader2,
  MapPin,
  ScanText,
  Sparkles,
  Target,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { Button, buttonStyles } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Progress } from '@/components/ui/Progress'
import { useApp } from '@/store/AppContext'
import { cn, formatDate } from '@/lib/utils'

const processingSteps = [
  { label: 'Upload concluído', detail: 'Arquivo armazenado com acesso privado', threshold: 0 },
  { label: 'Extraindo texto do PDF', detail: 'OCR e limpeza do conteúdo', threshold: 0.9 },
  { label: 'Identificando informações', detail: 'Experiências, formação e competências', threshold: 2.2 },
  { label: 'Gerando embeddings', detail: 'Vetores semânticos dos trechos do currículo', threshold: 3.6 },
  { label: 'Indexando no Pinecone', detail: 'Metadados vinculados ao seu usuário', threshold: 4.8 },
  { label: 'Montando análise estruturada', detail: 'Consolidando competências, experiências e lacunas', threshold: 5.8 },
]

export function ResumeAnalysisPage() {
  const { id } = useParams()
  const { resumes, toast, refreshResume } = useApp()
  const resume = resumes.find((item) => item.id === id)

  // Busca o currículo ao abrir a URL direta e acompanha o processamento assíncrono.
  useEffect(() => {
    if (!id) return
    if (resume && (resume.status === 'processed' || resume.status === 'failed')) return

    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    const poll = async () => {
      await refreshResume(id)
      if (!cancelled) timer = setTimeout(poll, 2500)
    }
    void poll()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [id, resume?.status, refreshResume])

  if (!resume) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted">
          <div className="size-8 animate-spin rounded-full border-2 border-line-strong border-t-brand" />
          <p className="text-[12px]">Carregando currículo…</p>
        </div>
      </div>
    )
  }

  if (resume.status === 'failed') {
    return (
      <Card>
        <EmptyState
          icon={AlertTriangle}
          title="Não foi possível analisar este currículo"
          description={resume.error ?? 'Envie o arquivo novamente para tentar de novo.'}
          action={
            <Link to="/resumes" className={buttonStyles('primary', 'sm')}>
              Voltar para currículos
            </Link>
          }
        />
      </Card>
    )
  }

  if (resume.status !== 'processed' || !resume.analysis) {
    return <ProcessingView filename={resume.filename} />
  }

  const analysis = resume.analysis

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/resumes"
            className="mb-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-muted transition hover:text-white"
          >
            <ArrowLeft className="size-3.5" /> Currículos
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-white">{resume.filename}</h1>
            {resume.isPrimary && <Badge tone="brand">Principal</Badge>}
            <Badge tone="ok" dot>
              Analisado com IA
            </Badge>
          </div>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted">
            <span className="flex items-center gap-1">
              <CalendarDays className="size-3.5" /> {formatDate(resume.createdAt)}
            </span>
            <span>{resume.sizeKb} KB</span>
            <span>{analysis.skills.length} competências identificadas</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => toast({ title: 'Download do arquivo', description: 'URL assinada com validade de 5 minutos seria gerada pelo backend.', tone: 'info' })}
          >
            <Download className="size-3.5" /> Baixar PDF
          </Button>
          <Link to={`/interviews/new?resumeId=${resume.id}`} className={buttonStyles('primary', 'sm')}>
            <Sparkles className="size-3.5" /> Usar em entrevista
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.55fr_1fr]">
        <div className="space-y-4">
          <Card className="relative overflow-hidden">
            <div className="glow -right-20 -top-20 size-48 bg-brand/20" />
            <div className="relative">
              <div className="flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-lg bg-brand/10 text-brand-soft">
                  <BrainCircuit className="size-4" />
                </span>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-soft/80">
                  Análise do currículo
                </p>
              </div>
              <p className="mt-4 text-[14px] leading-relaxed text-slate-300">{analysis.summary}</p>
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-line bg-surface-2/60 p-3.5">
                <Target className="mt-0.5 size-4 shrink-0 text-accent" />
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted">Objetivo profissional</p>
                  <p className="mt-1 text-[12.5px] text-slate-200">{analysis.objective}</p>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2">
              <Briefcase className="size-4 text-brand-soft" />
              <h2 className="font-display text-[15px] font-semibold text-slate-100">Experiência profissional</h2>
            </div>
            <div className="mt-5 space-y-6">
              {analysis.experiences.map((experience, index) => (
                <div key={`${experience.company}-${index}`} className="relative flex gap-4">
                  <div className="flex flex-col items-center">
                    <span className="mt-1 size-2.5 shrink-0 rounded-full bg-gradient-to-br from-brand-soft to-brand shadow-[0_0_0_4px_rgba(13,148,136,0.12)]" />
                    {index < analysis.experiences.length - 1 && (
                      <span className="mt-2 w-px flex-1 bg-gradient-to-b from-brand/30 to-line" />
                    )}
                  </div>
                  <div className={cn('min-w-0 flex-1', index < analysis.experiences.length - 1 && 'pb-2')}>
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <h3 className="text-[13.5px] font-semibold text-slate-100">{experience.role}</h3>
                      <span className="rounded-full border border-line bg-white/[0.03] px-2 py-0.5 text-[10.5px] text-muted">
                        {experience.period}
                      </span>
                    </div>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11.5px] text-muted">
                      <span className="flex items-center gap-1">
                        <Building2 className="size-3" /> {experience.company}
                      </span>
                      {experience.location && (
                        <span className="flex items-center gap-1">
                          <MapPin className="size-3" /> {experience.location}
                        </span>
                      )}
                    </p>
                    <ul className="mt-2.5 space-y-1.5">
                      {experience.highlights.map((highlight) => (
                        <li key={highlight} className="flex gap-2 text-[12px] leading-relaxed text-slate-300/90">
                          <span className="mt-[7px] size-1 shrink-0 rounded-full bg-brand-soft/60" />
                          {highlight}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card>
              <div className="flex items-center gap-2">
                <GraduationCap className="size-4 text-accent" />
                <h2 className="font-display text-[14px] font-semibold text-slate-100">Formação</h2>
              </div>
              <div className="mt-3.5 space-y-3">
                {analysis.education.map((education) => (
                  <div key={education.degree}>
                    <p className="text-[12.5px] font-medium text-slate-200">{education.degree}</p>
                    <p className="mt-0.5 text-[11px] text-muted">{education.school}</p>
                    <p className="text-[10.5px] text-muted/70">{education.period}</p>
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <div className="flex items-center gap-2">
                <BadgeCheck className="size-4 text-emerald-300" />
                <h2 className="font-display text-[14px] font-semibold text-slate-100">Certificações</h2>
              </div>
              <div className="mt-3.5 space-y-2.5">
                {analysis.certifications.length > 0 ? (
                  analysis.certifications.map((certification) => (
                    <p key={certification} className="flex gap-2 text-[12px] leading-relaxed text-slate-300">
                      <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-ok" />
                      {certification}
                    </p>
                  ))
                ) : (
                  <p className="text-[12px] text-muted">Nenhuma certificação identificada.</p>
                )}
              </div>
            </Card>
          </div>

          <Card>
            <div className="flex items-center gap-2">
              <FolderGit2 className="size-4 text-brand-soft" />
              <h2 className="font-display text-[15px] font-semibold text-slate-100">Projetos</h2>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {analysis.projects.map((project) => (
                <div key={project.name} className="rounded-xl border border-line bg-surface-2/50 p-3.5">
                  <p className="text-[12.5px] font-semibold text-slate-100">{project.name}</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{project.description}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <h2 className="font-display text-[14px] font-semibold text-slate-100">Competências técnicas</h2>
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {analysis.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-lg border border-brand/20 bg-brand/[0.08] px-2 py-1 text-[11px] font-medium text-brand-soft"
                >
                  {skill}
                </span>
              ))}
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2">
              <HeartHandshake className="size-4 text-sand" />
              <h2 className="font-display text-[14px] font-semibold text-slate-100">Comportamentais</h2>
            </div>
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {analysis.softSkills.map((skill) => (
                <span key={skill} className="rounded-lg border border-line bg-white/[0.04] px-2 py-1 text-[11px] text-slate-300">
                  {skill}
                </span>
              ))}
            </div>
          </Card>

          <Card>
            <div className="flex items-center gap-2">
              <Globe2 className="size-4 text-cyan-300" />
              <h2 className="font-display text-[14px] font-semibold text-slate-100">Idiomas</h2>
            </div>
            <div className="mt-3 space-y-2.5">
              {analysis.languages.map((language) => (
                <div key={language.name} className="flex items-center justify-between gap-3">
                  <span className="text-[12px] text-slate-300">{language.name}</span>
                  <span className="rounded-md bg-white/[0.04] px-2 py-0.5 text-[10.5px] text-muted">{language.level}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card className="border-warn/20 bg-warn/[0.035]">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-amber-300" />
              <h2 className="font-display text-[14px] font-semibold text-slate-100">Pontos a desenvolver</h2>
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Lacunas identificadas em relação às vagas que você está mirando.
            </p>
            <ul className="mt-3 space-y-2">
              {analysis.gaps.map((gap) => (
                <li key={gap} className="flex gap-2 text-[11.5px] leading-relaxed text-amber-100/80">
                  <span className="mt-[6px] size-1 shrink-0 rounded-full bg-amber-300/70" />
                  {gap}
                </li>
              ))}
            </ul>
          </Card>

          <div className="rounded-2xl border border-brand/25 bg-gradient-to-br from-brand/15 to-surface p-5">
            <p className="text-[13px] font-semibold text-white">Pronto para treinar?</p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              A Ava vai usar este currículo para montar perguntas sob medida.
            </p>
            <Link to={`/interviews/new?resumeId=${resume.id}`} className={buttonStyles('primary', 'sm', 'mt-3.5 w-full')}>
              Iniciar entrevista <ArrowRight className="size-3.5" />
            </Link>
          </div>

          <p className="px-1 text-[10px] leading-relaxed text-muted/60">
            A IA não inventa informações. Campos não encontrados no documento são marcados como não
            informados. O conteúdo do PDF é tratado como dado não confiável.
          </p>
        </div>
      </div>
    </div>
  )
}

function ProcessingView({ filename }: { filename: string }) {
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => setElapsed((value) => value + 0.25), 250)
    return () => clearInterval(interval)
  }, [])

  const activeIndex = processingSteps.filter((step) => elapsed >= step.threshold).length - 1
  const progress = useMemo(
    () => Math.min(96, Math.round((elapsed / processingSteps[processingSteps.length - 1].threshold) * 100)),
    [elapsed],
  )

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <Link
        to="/resumes"
        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted transition hover:text-white"
      >
        <ArrowLeft className="size-3.5" /> Currículos
      </Link>

      <Card className="relative overflow-hidden p-6 sm:p-8">
        <div className="glow -right-20 -top-24 size-64 bg-brand/25" />
        <div className="relative flex flex-col items-start gap-5 sm:flex-row sm:items-center">
          <div className="relative flex size-16 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-brand/25 to-cyan-800/15">
            <ScanText className="size-6 text-brand-soft" />
            <span className="absolute -bottom-1 -right-1 flex size-6 items-center justify-center rounded-full border border-line-strong bg-surface-2">
              <Loader2 className="size-3.5 animate-spin text-accent" />
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-soft/80">
              Processando com IA
            </p>
            <h1 className="mt-1 font-display text-xl font-semibold tracking-tight text-white">
              Analisando {filename}
            </h1>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
              Estamos extraindo o texto, identificando competências e preparando o contexto das suas
              entrevistas. Você pode sair — avisaremos quando terminar.
            </p>
            <div className="mt-3 flex items-center gap-3">
              <Progress value={progress} className="flex-1" />
              <span className="font-display text-[12px] font-semibold text-brand-soft">{progress}%</span>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1.2fr_1fr]">
        <Card>
          <h2 className="font-display text-[14px] font-semibold text-slate-100">Etapas do processamento</h2>
          <div className="mt-4 space-y-1">
            {processingSteps.map((step, index) => {
              const done = index < activeIndex
              const active = index === activeIndex
              return (
                <div key={step.label} className="flex gap-3 py-2">
                  <span
                    className={cn(
                      'mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full border text-[10px]',
                      done && 'border-ok/30 bg-ok/10 text-ok',
                      active && 'border-brand/40 bg-brand/10 text-brand-soft',
                      !done && !active && 'border-line bg-white/[0.03] text-muted/50',
                    )}
                  >
                    {done ? (
                      <Check className="size-3" strokeWidth={3} />
                    ) : active ? (
                      <Loader2 className="size-3 animate-spin" />
                    ) : (
                      index + 1
                    )}
                  </span>
                  <div>
                    <p
                      className={cn(
                        'text-[12.5px] font-medium',
                        done ? 'text-slate-300' : active ? 'text-white' : 'text-muted/60',
                      )}
                    >
                      {step.label}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-muted/70">{step.detail}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        <Card className="relative overflow-hidden">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted/60">Prévia da análise</p>
          <div className="mt-4 space-y-3">
            <div className="shimmer h-4 w-2/3 rounded-md" />
            <div className="shimmer h-3 w-full rounded-md" />
            <div className="shimmer h-3 w-5/6 rounded-md" />
            <div className="shimmer h-3 w-4/6 rounded-md" />
            <div className="pt-2">
              <div className="shimmer mb-2 h-3 w-1/3 rounded-md" />
              <div className="flex flex-wrap gap-1.5">
                {[8, 12, 10, 14, 9, 11, 7].map((width, index) => (
                  <span key={index} className="shimmer h-6 rounded-md" style={{ width: `${width * 4}px` }} />
                ))}
              </div>
            </div>
            <div className="pt-2">
              <div className="shimmer mb-2 h-3 w-1/4 rounded-md" />
              <div className="shimmer h-3 w-full rounded-md" />
              <div className="shimmer mt-2 h-3 w-5/6 rounded-md" />
            </div>
          </div>
          <div className="mt-5 flex items-center gap-2 rounded-lg border border-line bg-white/[0.02] px-3 py-2">
            <Sparkles className="size-3.5 text-brand-soft" />
            <p className="text-[10.5px] text-muted">Extração em andamento. Isso leva poucos segundos.</p>
          </div>
        </Card>
      </div>
    </div>
  )
}
