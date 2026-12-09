import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Clock,
  Filter,
  History as HistoryIcon,
  PlayCircle,
  Search,
  Sparkles,
  TrendingUp,
  Trophy,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button, buttonStyles } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/EmptyState'
import { useApp } from '@/store/AppContext'
import { areaLabel, levelLabel, typeLabel } from '@/lib/constants'
import { cn, formatDate, scoreTone } from '@/lib/utils'

const PAGE_SIZE = 5

export function HistoryPage() {
  const { interviews } = useApp()
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)

  const completed = interviews.filter((interview) => interview.status === 'completed')
  const scores = completed.map((interview) => interview.overallScore ?? 0)
  const avg = scores.length ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length) : 0
  const best = scores.length ? Math.max(...scores) : 0
  const minutes = completed.reduce((sum, interview) => sum + interview.duration, 0)

  const filtered = useMemo(() => {
    return interviews
      .filter((interview) => {
        if (statusFilter !== 'all' && interview.status !== statusFilter) return false
        if (typeFilter !== 'all' && interview.type !== typeFilter) return false
        if (query.trim()) {
          const haystack = `${interview.jobTitle} ${areaLabel(interview.area)} ${levelLabel(interview.level)}`.toLowerCase()
          if (!haystack.includes(query.trim().toLowerCase())) return false
        }
        return true
      })
      .sort(
        (a, b) =>
          new Date(b.finishedAt ?? b.startedAt).getTime() -
          new Date(a.finishedAt ?? a.startedAt).getTime(),
      )
  }, [interviews, query, statusFilter, typeFilter])

  useEffect(() => setPage(1), [query, statusFilter, typeFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sua trajetória"
        title="Histórico de entrevistas"
        description="Reveja seus resultados, compare evoluções e retome treinos pausados."
        actions={
          <Link to="/interviews/new" className={buttonStyles('primary', 'md')}>
            <Sparkles className="size-4" /> Nova entrevista
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { icon: HistoryIcon, label: 'Entrevistas concluídas', value: String(completed.length) },
          { icon: TrendingUp, label: 'Nota média', value: String(avg) },
          { icon: Trophy, label: 'Melhor nota', value: String(best) },
          { icon: Clock, label: 'Tempo de prática', value: `${minutes} min` },
        ].map((stat) => (
          <Card key={stat.label} className="p-4">
            <div className="flex items-center gap-2 text-muted">
              <stat.icon className="size-3.5" />
              <p className="text-[10.5px] uppercase tracking-wider">{stat.label}</p>
            </div>
            <p className="mt-2 font-display text-2xl font-semibold tracking-tight text-white">{stat.value}</p>
          </Card>
        ))}
      </div>

      <Card className="p-0">
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 lg:max-w-xs">
            <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por vaga ou área…"
              className="input pl-10 text-[13px]"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-[11px] text-muted">
              <Filter className="size-3.5" /> Filtrar:
            </span>
            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
              className="h-9 rounded-lg border border-line bg-surface-2/70 px-2.5 text-[12px] text-slate-300 outline-none transition focus:border-brand/50"
            >
              <option value="all">Todos os tipos</option>
              <option value="technical">Técnica</option>
              <option value="behavioral">Comportamental</option>
              <option value="mixed">Mista</option>
            </select>
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="h-9 rounded-lg border border-line bg-surface-2/70 px-2.5 text-[12px] text-slate-300 outline-none transition focus:border-brand/50"
            >
              <option value="all">Todos os status</option>
              <option value="completed">Concluídas</option>
              <option value="in_progress">Em andamento</option>
            </select>
            {(query || typeFilter !== 'all' || statusFilter !== 'all') && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setQuery('')
                  setTypeFilter('all')
                  setStatusFilter('all')
                }}
              >
                Limpar
              </Button>
            )}
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={HistoryIcon}
            title="Nenhuma entrevista encontrada"
            description={
              interviews.length === 0
                ? 'Faça sua primeira simulação para começar a acompanhar sua evolução.'
                : 'Ajuste os filtros para encontrar o que procura.'
            }
            action={
              <Link to="/interviews/new" className={buttonStyles('primary', 'sm')}>
                Iniciar entrevista
              </Link>
            }
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-line text-left">
                    {['Entrevista', 'Tipo', 'Data', 'Resultado', ''].map((head) => (
                      <th
                        key={head}
                        className="px-5 py-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted/60 first:pl-5 last:pr-5"
                      >
                        {head}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {pageItems.map((interview) => {
                    const done = interview.status === 'completed'
                    const score = interview.overallScore ?? interview.report?.overall ?? 0
                    const tone = scoreTone(score)
                    return (
                      <tr key={interview.id} className="group transition hover:bg-white/[0.02]">
                        <td className="max-w-[340px] px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <span
                              className={cn(
                                'flex size-9 shrink-0 items-center justify-center rounded-lg border border-line',
                                done ? tone.bg : 'bg-warn/10',
                              )}
                            >
                              {done ? (
                                <span className={cn('font-display text-[12px] font-semibold', tone.color)}>{score}</span>
                              ) : (
                                <PlayCircle className="size-4 text-amber-300" />
                              )}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-[12.5px] font-medium text-slate-100">{interview.jobTitle}</p>
                              <p className="truncate text-[10.5px] text-muted">
                                {areaLabel(interview.area)} · {levelLabel(interview.level)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-3.5">
                          <Badge tone={interview.type === 'technical' ? 'info' : interview.type === 'behavioral' ? 'brand' : 'neutral'}>
                            {typeLabel(interview.type)}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="flex items-center gap-1.5 text-[11.5px] text-slate-300">
                            <Calendar className="size-3 text-muted" />
                            {formatDate(interview.finishedAt ?? interview.startedAt, { year: undefined })}
                          </p>
                          <p className="mt-0.5 pl-[18px] text-[10px] text-muted">{interview.duration} min</p>
                        </td>
                        <td className="px-5 py-3.5">
                          {done ? (
                            <div>
                              <p className={cn('text-[12px] font-semibold', tone.color)}>{tone.label}</p>
                              <p className="text-[10px] text-muted">{interview.evaluations.length} respostas</p>
                            </div>
                          ) : (
                            <Badge tone="warn" dot>
                              Em andamento
                            </Badge>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Link
                            to={done ? `/interviews/${interview.id}/report` : `/interviews/${interview.id}/room`}
                            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-brand-soft opacity-80 transition group-hover:opacity-100 hover:text-white"
                          >
                            {done ? 'Ver relatório' : 'Retomar'}
                            <ArrowUpRight className="size-3.5" />
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="space-y-2.5 p-3 md:hidden">
              {pageItems.map((interview) => {
                const done = interview.status === 'completed'
                const score = interview.overallScore ?? interview.report?.overall ?? 0
                const tone = scoreTone(score)
                return (
                  <Link
                    key={interview.id}
                    to={done ? `/interviews/${interview.id}/report` : `/interviews/${interview.id}/room`}
                    className="flex items-center gap-3 rounded-xl border border-line bg-white/[0.02] p-3 transition hover:bg-white/[0.04]"
                  >
                    <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-lg border border-line', done ? tone.bg : 'bg-warn/10')}>
                      {done ? (
                        <span className={cn('font-display text-[13px] font-semibold', tone.color)}>{score}</span>
                      ) : (
                        <PlayCircle className="size-4 text-amber-300" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium text-slate-100">{interview.jobTitle}</p>
                      <p className="truncate text-[10.5px] text-muted">
                        {typeLabel(interview.type)} · {formatDate(interview.finishedAt ?? interview.startedAt, { year: undefined })}
                      </p>
                    </div>
                    {done ? (
                      <ArrowRight className="size-4 shrink-0 text-muted" />
                    ) : (
                      <Badge tone="warn">Retomar</Badge>
                    )}
                  </Link>
                )
              })}
            </div>

            <div className="flex items-center justify-between border-t border-line px-4 py-3 sm:px-5">
              <p className="text-[11px] text-muted">
                {filtered.length} resultado{filtered.length === 1 ? '' : 's'} · página {page} de {totalPages}
              </p>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
                  Anterior
                </Button>
                {Array.from({ length: totalPages }).map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setPage(index + 1)}
                    className={cn(
                      'size-7 rounded-lg text-[11px] font-medium transition',
                      page === index + 1 ? 'bg-brand/15 text-brand-soft' : 'text-muted hover:bg-white/5 hover:text-white',
                    )}
                  >
                    {index + 1}
                  </button>
                ))}
                <Button variant="ghost" size="sm" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>
                  Próxima
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>
    </div>
  )
}
