import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Download,
  FileText,
  Info,
  Lightbulb,
  MessageSquare,
  RotateCcw,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Badge } from '@/components/ui/Badge'
import { Button, buttonStyles } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState } from '@/components/ui/EmptyState'
import { Progress } from '@/components/ui/Progress'
import { ScoreRing } from '@/components/ui/ScoreRing'
import { areaLabel, levelLabel, typeLabel } from '@/lib/constants'
import { useApp } from '@/store/AppContext'
import { cn, formatDate, scoreTone } from '@/lib/utils'

export function ReportPage() {
  const { id } = useParams()
  const { getInterview, loadInterview } = useApp()
  const interview = id ? getInterview(id) : undefined
  const report = interview?.report
  const [openEvaluation, setOpenEvaluation] = useState<number | null>(0)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!id || interview?.report) return
    let active = true
    setLoading(true)
    void loadInterview(id).finally(() => {
      if (active) setLoading(false)
    })
    return () => {
      active = false
    }
  }, [id, interview?.report, loadInterview])

  if (loading && (!interview || !report)) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted">
          <div className="size-8 animate-spin rounded-full border-2 border-line-strong border-t-brand" />
          <p className="text-[12px]">Carregando relatório…</p>
        </div>
      </div>
    )
  }

  if (!interview || !report) {
    return (
      <Card>
        <EmptyState
          icon={FileText}
          title="Relatório não disponível"
          description="Finalize a entrevista para gerar a avaliação completa com evidências."
          action={
            <Link
              to={id ? `/interviews/${id}/room` : '/history'}
              className="text-[13px] font-medium text-brand-soft hover:text-white"
            >
              {id ? 'Voltar para a entrevista' : 'Ver histórico'} →
            </Link>
          }
        />
      </Card>
    )
  }

  const tone = scoreTone(report.overall)
  const subscores = [
    { label: 'Avaliação técnica', value: report.technical, tone: 'brand' as const },
    { label: 'Comportamental', value: report.behavioral, tone: 'info' as const },
    { label: 'Clareza', value: report.clarity, tone: 'ok' as const },
    { label: 'Organização das ideias', value: report.organization, tone: 'warn' as const },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            to="/history"
            className="mb-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-muted transition hover:text-white"
          >
            <ArrowLeft className="size-3.5" /> Histórico de entrevistas
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
              Relatório de desempenho
            </h1>
            <Badge tone={report.overall >= 80 ? 'ok' : report.overall >= 65 ? 'brand' : 'warn'}>
              {tone.label}
            </Badge>
          </div>
          <p className="mt-1.5 text-[12px] text-muted">
            {interview.jobTitle} · {areaLabel(interview.area)} · {levelLabel(interview.level)} ·{' '}
            {typeLabel(interview.type)} · {formatDate(interview.finishedAt ?? interview.startedAt)}
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            <Download className="size-3.5" /> Baixar relatório
          </Button>
          <Link to="/interviews/new" className={buttonStyles('primary', 'sm')}>
            <RotateCcw className="size-3.5" /> Repetir treino
          </Link>
        </div>
      </div>

      <Card className="relative overflow-hidden p-5 sm:p-7">
        <div className="glow -right-24 -top-24 size-72 bg-brand/20" />
        <div className="relative grid grid-cols-1 gap-6 lg:grid-cols-[auto_1fr] lg:items-center">
          <div className="flex items-center gap-5">
            <div className="relative">
              <div className="absolute inset-0 rounded-full bg-gradient-to-br from-brand/25 to-accent/10 blur-xl" />
              <ScoreRing value={report.overall} size={136} stroke={10} sublabel="de 100" />
            </div>
            <div className="lg:hidden">
              <p className="text-[11px] uppercase tracking-widest text-muted">Nota geral</p>
              <p className={cn('mt-1 font-display text-lg font-semibold', tone.color)}>{tone.label}</p>
              <p className="mt-1 text-[11px] text-muted">
                {report.answeredCount} de {report.totalQuestions} perguntas respondidas
              </p>
            </div>
          </div>

          <div>
            <div className="hidden items-center gap-3 lg:flex">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brand-soft/80">
                Visão geral
              </p>
              <Badge tone="neutral">{tone.label}</Badge>
              <span className="text-[11px] text-muted">
                {report.answeredCount} de {report.totalQuestions} perguntas respondidas
              </span>
            </div>
            <p className="mt-2 text-[13.5px] leading-relaxed text-slate-300">{report.summary}</p>

            <div className="mt-5 grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
              {subscores.map((subscore) => (
                <div key={subscore.label}>
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] text-muted">{subscore.label}</span>
                    <span className="font-display text-[12px] font-semibold text-slate-100">{subscore.value}</span>
                  </div>
                  <Progress value={subscore.value} tone={subscore.tone} className="mt-1.5" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="border-ok/15 bg-ok/[0.025]">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg border border-ok/25 bg-ok/10 text-ok">
              <TrendingUp className="size-4" />
            </span>
            <div>
              <h2 className="font-display text-[14px] font-semibold text-slate-100">Principais pontos fortes</h2>
              <p className="text-[10.5px] text-muted">Evidências observadas nas suas respostas</p>
            </div>
          </div>
          <ul className="mt-4 space-y-2.5">
            {report.strengths.map((strength) => (
              <li key={strength} className="flex gap-2.5 text-[12.5px] leading-relaxed text-slate-300">
                <Check className="mt-0.5 size-3.5 shrink-0 text-ok" strokeWidth={2.5} />
                {strength}
              </li>
            ))}
          </ul>
        </Card>

        <Card className="border-warn/15 bg-warn/[0.025]">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg border border-warn/25 bg-warn/10 text-amber-300">
              <Target className="size-4" />
            </span>
            <div>
              <h2 className="font-display text-[14px] font-semibold text-slate-100">Pontos de melhoria</h2>
              <p className="text-[10.5px] text-muted">O que mais impactou sua nota</p>
            </div>
          </div>
          <ul className="mt-4 space-y-2.5">
            {report.improvements.map((improvement) => (
              <li key={improvement} className="flex gap-2.5 text-[12.5px] leading-relaxed text-slate-300">
                <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-amber-300/80" />
                {improvement}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg border border-brand/25 bg-brand/10 text-brand-soft">
              <BookOpen className="size-4" />
            </span>
            <div>
              <h2 className="font-display text-[14px] font-semibold text-slate-100">Plano de preparação</h2>
              <p className="text-[10.5px] text-muted">Recomendações priorizadas a partir das lacunas identificadas</p>
            </div>
          </div>
          <Badge tone="brand">
            <Sparkles className="size-3" /> Personalizado
          </Badge>
        </div>

        <div className={cn('mt-4 grid grid-cols-1 gap-3', report.studyPlan.length > 1 && 'lg:grid-cols-2')}>
          {report.studyPlan.map((topic) => (
            <div key={topic.topic} className="rounded-xl border border-line bg-surface-2/50 p-4">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[13px] font-semibold text-slate-100">{topic.topic}</p>
                <Badge tone={topic.priority === 'alta' ? 'danger' : topic.priority === 'média' ? 'warn' : 'neutral'}>
                  prioridade {topic.priority}
                </Badge>
              </div>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">{topic.why}</p>
              <ul className="mt-2.5 space-y-1.5">
                {topic.actions.map((action) => (
                  <li key={action} className="flex gap-2 text-[11px] leading-relaxed text-slate-300/85">
                    <Lightbulb className="mt-0.5 size-3 shrink-0 text-brand-soft/70" />
                    {action}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-3 pt-5 sm:px-6">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg border border-accent/25 bg-accent/10 text-cyan-300">
              <MessageSquare className="size-4" />
            </span>
            <div>
              <h2 className="font-display text-[14px] font-semibold text-slate-100">Avaliação por resposta</h2>
              <p className="text-[10.5px] text-muted">Notas com justificativas e evidências</p>
            </div>
          </div>
          <span className="text-[11px] text-muted">
            {report.evaluations.length} {report.evaluations.length === 1 ? 'resposta avaliada' : 'respostas avaliadas'}
          </span>
        </div>

        <div className="divide-y divide-line">
          {report.evaluations.map((evaluation, index) => {
            const open = openEvaluation === index
            const evaluationTone = scoreTone(evaluation.score)
            return (
              <div key={evaluation.id}>
                <button
                  onClick={() => setOpenEvaluation(open ? null : index)}
                  className="flex w-full items-center gap-3 px-5 py-4 text-left transition hover:bg-white/[0.02] sm:px-6"
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-line bg-white/[0.03] font-display text-[11px] text-muted">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-medium leading-snug text-slate-200">{evaluation.question}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Badge tone={evaluation.type === 'technical' ? 'info' : 'brand'} className="text-[9.5px]">
                        {evaluation.topic}
                      </Badge>
                      <span className="text-[10px] text-muted">
                        {evaluation.type === 'technical' ? 'Técnica' : 'Comportamental'}
                      </span>
                    </div>
                  </div>
                  <span className={cn('shrink-0 whitespace-nowrap font-display text-sm font-semibold', evaluationTone.color)}>
                    {evaluation.score}
                    <span className="text-[10px] font-normal text-muted">/100</span>
                  </span>
                  <ChevronDown className={cn('size-4 text-muted transition', open && 'rotate-180')} />
                </button>

                {open && (
                  <div className="anim-fade space-y-3 px-5 pb-5 sm:pl-[72px] sm:pr-6">
                    <div className="rounded-xl border border-line bg-surface-2/60 p-3.5">
                      <p className="mb-1 text-[10px] font-medium uppercase tracking-wider text-muted/70">Sua resposta</p>
                      <p className="text-[11.5px] leading-relaxed text-slate-300/90">{evaluation.answer}</p>
                    </div>
                    <div className="rounded-xl border border-brand/20 bg-brand/[0.05] p-3.5">
                      <p className="mb-1 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-brand-soft/80">
                        <Sparkles className="size-3" /> Feedback
                      </p>
                      <p className="text-[11.5px] leading-relaxed text-slate-300">{evaluation.feedback}</p>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <div className="rounded-lg border border-ok/15 bg-ok/[0.03] p-3">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-emerald-300/80">Pontos fortes</p>
                        <ul className="mt-1.5 space-y-1">
                          {evaluation.strengths.map((strength) => (
                            <li key={strength} className="flex gap-1.5 text-[10.5px] text-slate-300/85">
                              <Check className="mt-0.5 size-2.5 shrink-0 text-ok" /> {strength}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div className="rounded-lg border border-warn/15 bg-warn/[0.03] p-3">
                        <p className="text-[10px] font-medium uppercase tracking-wider text-amber-300/80">A melhorar</p>
                        <ul className="mt-1.5 space-y-1">
                          {evaluation.weaknesses.map((weakness) => (
                            <li key={weakness} className="flex gap-1.5 text-[10.5px] text-slate-300/85">
                              <span className="mt-[5px] size-1 shrink-0 rounded-full bg-amber-300/70" /> {weakness}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </Card>

      <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-line bg-surface/50 p-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 size-4 shrink-0 text-muted" />
          <p className="max-w-3xl text-[10.5px] leading-relaxed text-muted/80">
            As notas são indicativas, baseadas no conteúdo das suas respostas nesta simulação, e não
            representam uma medida científica nem garantia de aprovação em processos seletivos. Use o
            relatório como um guia de estudo.
          </p>
        </div>
        <Link to="/history" className={buttonStyles('secondary', 'sm', 'shrink-0')}>
          Ver histórico <ArrowRight className="size-3.5" />
        </Link>
      </div>

    </div>
  )
}
