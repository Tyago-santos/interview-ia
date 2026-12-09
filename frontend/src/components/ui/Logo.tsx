import { Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

export function Logo({
  compact = false,
  to = '/',
  className,
}: {
  compact?: boolean
  to?: string
  className?: string
}) {
  return (
    <Link to={to} className={cn('group inline-flex items-center gap-2.5', className)}>
      <span className="relative flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand to-cyan-800 shadow-lg shadow-brand/25 ring-1 ring-white/20 transition group-hover:shadow-brand/40">
        <Sparkles className="size-[18px] text-white" strokeWidth={2.2} />
        <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-sand ring-2 ring-canvas" />
      </span>
      {!compact && (
        <span className="font-display text-[17px] font-semibold tracking-tight text-white">
          Interview<span className="text-brand-soft">AI</span>
        </span>
      )}
    </Link>
  )
}
