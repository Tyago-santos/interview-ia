import { useId } from 'react'
import { cn } from '@/lib/utils'

export function ScoreRing({
  value,
  size = 120,
  stroke = 9,
  label,
  sublabel,
  className,
}: {
  value: number
  size?: number
  stroke?: number
  label?: string
  sublabel?: string
  className?: string
}) {
  const id = useId()
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference - (Math.min(100, Math.max(0, value)) / 100) * circumference

  return (
    <div className={cn('relative inline-flex items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#5eead4" />
            <stop offset="45%" stopColor="#0d9488" />
            <stop offset="100%" stopColor="#e7c68f" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={radius} strokeWidth={stroke} fill="none" stroke="rgba(255,255,255,0.07)" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={stroke}
          fill="none"
          stroke={`url(#${id})`}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-2xl font-semibold tracking-tight text-white">
          {label ?? Math.round(value)}
        </span>
        {sublabel && <span className="mt-0.5 text-[10px] uppercase tracking-widest text-muted">{sublabel}</span>}
      </div>
    </div>
  )
}
