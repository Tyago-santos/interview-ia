import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  Clock,
  FileText,
  Flame,
  PlayCircle,
  Sparkles,
  Target,
  TrendingUp,
  Wand2,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Card, CardHeader } from '@/components/ui/Card'
import { Progress } from '@/components/ui/Progress'
import { ScoreRing } from '@/components/ui/ScoreRing'
import { Sparkline, ScoreChart } from '@/components/charts/ScoreChart'
import { buttonStyles } from '@/components/ui/Button'
import { recommendations } from '@/data/mock'
import { useApp } from '@/store/AppContext'
import { areaLabel, levelLabel, typeLabel } from '@/lib/constants'
import { cn, formatShortDate, scoreTone } from '@/lib/utils'

const recIcons = {
  warn: Target,
  brand: Wand2,
  info: BookOpen,
}

const recTones = {
  warn: 'border-warn/25 bg-warn/10 text-amber-300',
  brand: 'border-brand/25 bg-brand/10 text-brand-soft',
  info: 'border-accent/25 bg-accent/10 text-cyan-300',
}

export function DashboardPage() {
  const { user, interviews, resumes } = useApp()
  const completed = interviews
    .filter((interview) => interview.status === 'completed' && interview.report)
    .sort(
      (a, b) =>
        new Date(b.finishedAt ?? b.startedAt).getTime() -
        new Date(a.finishedAt ?? a.startedAt).getTime(),
    )
  const inProgress = interviews.find((interview) => interview.status === 'in_progress')
  const primaryResume = resumes.find((resume) => resume.isPrimary) ?? resumes[0]

  const scores = completed.map((interview) => interview.overallScore ?? interview.report?.overall ?? 0)
  const last = scores[0] ?? 0
  const previous = scores[1] ?? last
  const delta = last - previous
  const avg = scores.length ? Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length) : 0
  const best = scores.length ? Math.max(...scores) : 0
  const bestInterview = completed.find((i) => (i.overallScore ?? 0) === best)
  const latestReport = completed[0]?.report
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'
  const firstName = user.name.split(' ')[0]

  const profileCompletion = Math.min(
    100,
    (user.name ? 15 : 0) +
      (user.email ? 10 : 0) +
      (user.headline ? 10 : 0) +
      (user.bio ? 10 : 0) +
      (user.location ? 5 : 0) +
      (user.skills.length > 0 ? 15 : 0) +
      (primaryResume?.analysis ? 20 : 0) +
      (primaryResume?.status === 'processed' ? 15 : 0),
  )

  const chartData = completed
    .slice(0, 6)
    .reverse()
    .map((interview) => ({
      label: formatShortDate(interview.finishedAt ?? interview.startedAt),
      value: interview.overallScore ?? interview.report?.overall ?? 0,
    }))

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl border border-line bg-surface/60 p-6 backdrop-blur-xl sm:p-8">
        <div className="bg-grid absolute inset-0 opacity-50" />
        <div className="glow -right-24 -top-24 size-[360px] bg-brand/25" />
        <div className="glow bottom-[-120px] left-1/3 size-[280px] bg-accent/10" />

        <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand" dot>
                Preparação ativa
              </Badge>
              <span className="flex items-center gap-1.5 text-[11.5px] text-muted">
                <Calendar className="size-3.5" />
                {new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' })}
              </span>
            </div>
            <h1 className="mt-4 font-display text-[28px] font-semibold leading-tight tracking-tight text-white sm:text-[34px]">
              {greeting}, {firstName}.{' '}
              <span className="text-gradient">Vamos treinar?</span>
            </h1>
            <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-muted">
              {latestReport
                ? `Sua última entrevista rendeu ${last} pontos. ${delta >= 0 ? 'Você está evoluindo' : 'Vamos revisar os pontos de melhoria'} — a IA já está pronta para o próximo desafio.`
                : 'Envie seu currículo e faça sua primeira entrevista simulada para receber um diagnóstico personalizado.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Link to="/interviews/new" className={buttonStyles('primary', 'lg')}>
                <Sparkles className="size-4" />
                Iniciar entrevista
              </Link>
              <Link to="/resumes" className={buttonStyles('secondary', 'lg')}>
                <FileText className="size-4" />
                {primaryResume?.analysis ? 'Ver meu currículo' : 'Enviar currículo'}
              </Link>
            </div>
          </div>

          <div className="relative mx-auto hidden size-[240px] shrink-0 items-center justify-center sm:flex lg:mr-6">
            <div className="absolute inset-0 rounded-full border border-brand/20" />
            <div className="absolute inset-6 rounded-full border border-brand/15" />
            <div className="absolute inset-12 rounded-full border border-brand/10" />
            <div className="animate-float absolute inset-10 rounded-full bg-gradient-to-br from-brand/30 to-cyan-700/10 blur-2xl" />
            <div className="relative flex size-28 items-center justify-center rounded-3xl border border-white/10 bg-gradient-to-br from-brand/25 to-cyan-800/20 shadow-2xl shadow-brand/20 backdrop-blur-xl">
              <Sparkles className="size-10 text-brand-soft" strokeWidth={1.6} />
              <span className="absolute -right-1 -top-1 size-3 rounded-full bg-accent shadow-[0_0_12px_rgba(34,211,238,0.8)]" />
            </div>
            <span className="absolute left-0 top-6 flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface-2/90 px-2.5 py-1.5 text-[10.5px] font-medium text-slate-300 shadow-xl backdrop-blur">
              <FileText className="size-3 text-brand-soft" /> Currículo
            </span>
            <span className="absolute -right-2 top-1/2 flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface-2/90 px-2.5 py-1.5 text-[10.5px] font-medium text-slate-300 shadow-xl backdrop-blur">
              <Target className="size-3 text-accent" /> Vaga
            </span>
            <span className="absolute bottom-4 left-6 flex items-center gap-1.5 rounded-lg border border-line-strong bg-surface-2/90 px-2.5 py-1.5 text-[10.5px] font-medium text-slate-300 shadow-xl backdrop-blur">
              <TrendingUp className="size-3 text-ok" /> Contexto
            </span>
          </div>
        </div>
      </section>

      {inProgress && (
        <div className="anim-in flex flex-col gap-3 rounded-2xl border border-warn/25 bg-gradient-to-r from-warn/[0.09] to-transparent p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border border-warn/25 bg-warn/10 text-amber-300">
              <PlayCircle className="size-4" />
            </span>
            <div>
              <p className="text-[13.5px] font-semibold text-slate-100">Você tem uma entrevista em andamento</p>
              <p className="mt-0.5 text-[12px] text-muted">
                {inProgress.jobTitle} · {typeLabel(inProgress.type)} · {inProgress.evaluations.length} de{' '}
                {inProgress.plan.length} perguntas respondidas
              </p>
            </div>
          </div>
          <Link to={`/interviews/${inProgress.id}/room`} className={buttonStyles('secondary', 'sm')}>
            Retomar entrevista <ArrowRight className="size-3.5" />
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="anim-in relative overflow-hidden">
          <div className="flex items-start justify-between">
            <span className="flex size-10 items-center justify-center rounded-xl border border-brand/20 bg-brand/10 text-brand-soft">
              <PlayCircle className="size-[18px]" />
            </span>
            {scores.length > 1 && <Sparkline data={[...scores].reverse()} />}
          </div>
          <p className="mt-4 text-[12px] text-muted">Entrevistas realizadas</p>
          <p className="mt-0.5 font-display text-3xl font-semibold tracking-tight text-white">
            {completed.length}
          </p>
          <p className="mt-1 text-[11.5px] text-muted">
            <span className="font-medium text-ok">+{Math.min(completed.length, 3)}</span> nos últimos 30 dias
          </p>
        </Card>

        <Card className="anim-in relative overflow-hidden" style={{ animationDelay: '60ms' }}>
          <div className="flex items-start justify-between">
            <span className="flex size-10 items-center justify-center rounded-xl border border-accent/20 bg-accent/10 text-cyan-300">
              <TrendingUp className="size-[18px]" />
            </span>
            <Badge tone={delta >= 0 ? 'ok' : 'danger'}>
              {delta >= 0 ? '↑' : '↓'} {Math.abs(delta)} pts
            </Badge>
          </div>
          <p className="mt-4 text-[12px] text-muted">Nota média</p>
          <p className="mt-0.5 font-display text-3xl font-semibold tracking-tight text-white">{avg}</p>
          <p className="mt-1 text-[11.5px] text-muted">comparado à entrevista anterior</p>
        </Card>

        <Card className="anim-in relative overflow-hidden" style={{ animationDelay: '120ms' }}>
          <div className="flex items-start justify-between">
            <span className="flex size-10 items-center justify-center rounded-xl border border-warn/20 bg-warn/10 text-amber-300">
              <Flame className="size-[18px]" />
            </span>
            <span className="text-[11px] text-muted">recorde</span>
          </div>
          <p className="mt-4 text-[12px] text-muted">Melhor resultado</p>
          <p className="mt-0.5 font-display text-3xl font-semibold tracking-tight text-white">{best}</p>
          <p className="mt-1 truncate text-[11.5px] text-muted">{bestInterview?.jobTitle ?? '—'}</p>
        </Card>

        <Card className="anim-in relative overflow-hidden" style={{ animationDelay: '180ms' }}>
          <div className="flex items-start justify-between">
            <span className="flex size-10 items-center justify-center rounded-xl border border-ok/20 bg-ok/10 text-emerald-300">
              <Target className="size-[18px]" />
            </span>
            <span className="font-display text-sm font-semibold text-ok">{profileCompletion}%</span>
          </div>
          <p className="mt-4 text-[12px] text-muted">Perfil de preparação</p>
          <p className="mt-0.5 font-display text-3xl font-semibold tracking-tight text-white">
            {profileCompletion >= 80 ? 'Completo' : 'Em progresso'}
          </p>
          <Progress value={profileCompletion} tone="ok" className="mt-2" />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.65fr_1fr]">
        <div className="space-y-4">
          <Card className="p-5 sm:p-6">
            <CardHeader
              title="Evolução do desempenho"
              description="Pontuação geral das suas últimas entrevistas"
              action={
                <div className="flex items-center gap-2">
                  <Badge tone="ok" dot>
                    +{Math.max(delta, 0)} pts
                  </Badge>
                  <span className="hidden text-[11px] text-muted sm:inline">6 últimas</span>
                </div>
              }
            />
            <div className="mt-5">
              {chartData.length >= 2 ? (
                <ScoreChart data={chartData} />
              ) : (
                <div className="flex h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-line text-center">
                  <TrendingUp className="size-6 text-muted/40" />
                  <p className="mt-2 text-[13px] text-muted">Faça ao menos 2 entrevistas para ver sua evolução</p>
                </div>
              )}
            </div>
            {latestReport && (
              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                <span className="text-[11px] text-muted">Destaques recentes:</span>
                {latestReport.strengths.slice(0, 2).map((strength) => (
                  <Badge key={strength} tone="neutral">
                    {strength}
                  </Badge>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-0">
            <div className="flex items-center justify-between px-5 pb-3 pt-5 sm:px-6">
              <div>
                <h3 className="font-display text-[15px] font-semibold tracking-tight text-slate-100">
                  Últimas entrevistas
                </h3>
                <p className="mt-0.5 text-[12px] text-muted">Resultados e relatórios recentes</p>
              </div>
              <Link
                to="/history"
                className="flex items-center gap-1 text-[12px] font-medium text-brand-soft transition hover:text-white"
              >
                Ver todas <ArrowRight className="size-3.5" />
              </Link>
            </div>

            <div className="divide-y divide-line">
              {completed.slice(0, 3).map((interview) => {
                const score = interview.overallScore ?? 0
                const tone = scoreTone(score)
                return (
                  <Link
                    key={interview.id}
                    to={`/interviews/${interview.id}/report`}
                    className="group flex items-center gap-3 px-5 py-3.5 transition hover:bg-white/[0.025] sm:px-6"
                  >
                    <span
                      className={cn(
                        'flex size-11 shrink-0 flex-col items-center justify-center rounded-xl border font-display text-sm font-semibold',
                        tone.bg,
                        tone.color,
                        'border-white/[0.07]',
                      )}
                    >
                      {score}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-slate-100">{interview.jobTitle}</p>
                      <p className="mt-0.5 truncate text-[11px] text-muted">
                        {areaLabel(interview.area)} · {levelLabel(interview.level)} ·{' '}
                        {formatShortDate(interview.finishedAt ?? interview.startedAt)}
                      </p>
                    </div>
                    <Badge tone={interview.type === 'technical' ? 'info' : interview.type === 'behavioral' ? 'brand' : 'neutral'}>
                      {typeLabel(interview.type)}
                    </Badge>
                    <ArrowUpRight className="size-4 shrink-0 text-muted/50 transition group-hover:text-brand-soft" />
                  </Link>
                )
              })}
              {completed.length === 0 && (
                <div className="px-6 py-8 text-center text-[13px] text-muted">
                  Nenhuma entrevista concluída ainda.
                </div>
              )}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="relative overflow-hidden">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-brand/10 text-brand-soft">
                  <FileText className="size-4" />
                </span>
                <div>
                  <p className="text-[12.5px] font-medium text-slate-100">Currículo principal</p>
                  <p className="text-[10.5px] text-muted">fonte das suas perguntas</p>
                </div>
              </div>
              <Badge tone={primaryResume?.status === 'processed' ? 'ok' : 'warn'} dot>
                {primaryResume?.status === 'processed' ? 'Analisado' : 'Processando'}
              </Badge>
            </div>

            {primaryResume ? (
              <>
                <div className="mt-4 rounded-xl border border-line bg-surface-2/60 p-3">
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-white/[0.05] text-[10px] font-bold text-brand-soft">
                      PDF
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[12px] font-medium text-slate-200">{primaryResume.filename}</p>
                      <p className="text-[10.5px] text-muted">
                        {primaryResume.sizeKb} KB · {formatShortDate(primaryResume.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {primaryResume.analysis?.skills.slice(0, 4).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-md bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-slate-300"
                      >
                        {skill}
                      </span>
                    ))}
                    {(primaryResume.analysis?.skills.length ?? 0) > 4 && (
                      <span className="rounded-md bg-white/[0.05] px-1.5 py-0.5 text-[10px] text-muted">
                        +{(primaryResume.analysis?.skills.length ?? 0) - 4}
                      </span>
                    )}
                  </div>
                </div>
                <Link
                  to={`/resumes/${primaryResume.id}`}
                  className="mt-3 flex items-center justify-between rounded-lg px-1 py-1 text-[12px] font-medium text-brand-soft transition hover:text-white"
                >
                  Ver análise completa <ArrowRight className="size-3.5" />
                </Link>
              </>
            ) : (
              <div className="mt-4 rounded-xl border border-dashed border-line p-4 text-center">
                <p className="text-[12px] text-muted">Nenhum currículo enviado ainda.</p>
                <Link to="/resumes" className={buttonStyles('outline', 'sm', 'mt-3')}>
                  Enviar currículo
                </Link>
              </div>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Recomendações para você"
              description="Baseadas no seu último relatório"
              action={<Wand2 className="size-4 text-brand-soft" />}
            />
            <div className="mt-4 space-y-2.5">
              {recommendations.map((rec) => {
                const Icon = recIcons[rec.tone]
                return (
                  <div
                    key={rec.id}
                    className="group flex cursor-pointer gap-3 rounded-xl border border-transparent p-2.5 transition hover:border-line hover:bg-white/[0.025]"
                  >
                    <span className={cn('mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border', recTones[rec.tone])}>
                      <Icon className="size-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-medium leading-snug text-slate-100">{rec.title}</p>
                      <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted">{rec.reason}</p>
                      <p className="mt-1.5 flex items-center gap-1 text-[10px] text-muted/70">
                        <Clock className="size-3" /> {rec.minutes} min · {rec.tag}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>

          <div className="relative overflow-hidden rounded-2xl border border-brand/25 bg-gradient-to-br from-brand/15 via-surface-2 to-surface p-5">
            <div className="glow -right-10 -top-10 size-40 bg-brand/30" />
            <div className="relative">
              <div className="flex items-center gap-2">
                <Avatar name="Ava" size="sm" gradient={1} />
                <div>
                  <p className="text-[12px] font-medium text-slate-100">Ava · sua entrevistadora</p>
                  <p className="text-[10px] text-muted">disponível agora</p>
                </div>
              </div>
              <p className="mt-3 text-[12.5px] leading-relaxed text-slate-300">
                “Li seu currículo e a vaga. Quer treinar uma entrevista focada em{' '}
                {primaryResume?.analysis?.skills[1] ?? 'suas experiências'}?”
              </p>
              <Link to="/interviews/new" className={buttonStyles('soft', 'sm', 'mt-3.5 w-full')}>
                Começar com a Ava <ArrowRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
