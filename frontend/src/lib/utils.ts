export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

export function initials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function formatDate(iso: string, opts?: Intl.DateTimeFormatOptions) {
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...opts,
  })
}

export function formatShortDate(iso: string) {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })
}

export function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function formatRelative(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const days = Math.floor(diff / 86_400_000)
  if (days <= 0) return 'hoje'
  if (days === 1) return 'ontem'
  if (days < 30) return `há ${days} dias`
  const months = Math.floor(days / 30)
  return `há ${months} ${months === 1 ? 'mês' : 'meses'}`
}

export function clamp(value: number, min = 0, max = 100) {
  return Math.min(max, Math.max(min, value))
}

export function scoreTone(score: number) {
  if (score >= 85) return { label: 'Excelente', color: 'text-ok', bg: 'bg-ok/10', ring: 'ring-ok/30' }
  if (score >= 70) return { label: 'Bom', color: 'text-brand-soft', bg: 'bg-brand/10', ring: 'ring-brand/30' }
  if (score >= 55)
    return { label: 'Em evolução', color: 'text-warn', bg: 'bg-warn/10', ring: 'ring-warn/30' }
  return { label: 'Precisa atenção', color: 'text-danger', bg: 'bg-danger/10', ring: 'ring-danger/30' }
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
