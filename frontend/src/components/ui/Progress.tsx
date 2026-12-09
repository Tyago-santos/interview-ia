import { cn } from '@/lib/utils'

const tones: Record<string, string> = {
  brand: 'from-brand to-teal-400',
  ok: 'from-emerald-400 to-teal-300',
  warn: 'from-amber-400 to-orange-300',
  danger: 'from-rose-400 to-rose-300',
  info: 'from-cyan-400 to-sky-300',
}

export function Progress({
  value,
  tone = 'brand',
  className,
  trackClassName,
}: {
  value: number
  tone?: keyof typeof tones
  className?: string
  trackClassName?: string
}) {
  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]', trackClassName)}>
      <div
        className={cn('h-full rounded-full bg-gradient-to-r transition-all duration-700', tones[tone], className)}
        style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
      />
    </div>
  )
}
