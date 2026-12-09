import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Tone = 'brand' | 'ok' | 'warn' | 'danger' | 'info' | 'neutral'

const tones: Record<Tone, string> = {
  brand: 'border-brand/25 bg-brand/10 text-brand-soft',
  ok: 'border-ok/25 bg-ok/10 text-emerald-300',
  warn: 'border-warn/25 bg-warn/10 text-amber-300',
  danger: 'border-danger/25 bg-danger/10 text-rose-300',
  info: 'border-accent/25 bg-accent/10 text-cyan-300',
  neutral: 'border-line-strong bg-white/[0.05] text-slate-300',
}

export function Badge({
  tone = 'neutral',
  className,
  children,
  dot,
}: {
  tone?: Tone
  className?: string
  children: ReactNode
  dot?: boolean
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide',
        tones[tone],
        className,
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}
