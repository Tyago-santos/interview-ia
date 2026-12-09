import { useId, useMemo, useState } from 'react'
import { cn } from '@/lib/utils'

export interface ChartPoint {
  label: string
  value: number
}

function smoothPath(points: Array<{ x: number; y: number }>) {
  if (points.length < 2) return ''
  let d = `M ${points[0].x} ${points[0].y}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[i + 2] ?? p2
    const t = 0.18
    const c1x = p1.x + (p2.x - p0.x) * t
    const c1y = p1.y + (p2.y - p0.y) * t
    const c2x = p2.x - (p3.x - p1.x) * t
    const c2y = p2.y - (p3.y - p1.y) * t
    d += ` C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p2.x} ${p2.y}`
  }
  return d
}

export function ScoreChart({
  data,
  className,
  height = 240,
}: {
  data: ChartPoint[]
  className?: string
  height?: number
}) {
  const gradId = useId()
  const [hover, setHover] = useState<number | null>(null)
  const width = 680
  const padding = { top: 18, right: 38, bottom: 34, left: 38 }
  const innerW = width - padding.left - padding.right
  const innerH = height - padding.top - padding.bottom

  const min = 40
  const max = 100

  const points = useMemo(
    () =>
      data.map((point, index) => {
        const x = padding.left + (innerW * index) / Math.max(data.length - 1, 1)
        const y = padding.top + innerH - ((point.value - min) / (max - min)) * innerH
        return { ...point, x, y }
      }),
    [data, innerH, innerW, padding.left, padding.top],
  )

  const line = smoothPath(points)
  const area = `${line} L ${points[points.length - 1]?.x ?? padding.left} ${padding.top + innerH} L ${padding.left} ${padding.top + innerH} Z`
  const active = hover !== null ? points[hover] : null
  const gridValues = [50, 60, 70, 80, 90, 100]

  return (
    <div className={cn('relative w-full', className)}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-label="Evolução das notas das entrevistas"
      >
        <defs>
          <linearGradient id={`${gradId}-area`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0d9488" stopOpacity="0.32" />
            <stop offset="60%" stopColor="#0d9488" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#0d9488" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={`${gradId}-line`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="55%" stopColor="#0d9488" />
            <stop offset="100%" stopColor="#e7c68f" />
          </linearGradient>
        </defs>

        {gridValues.map((value) => {
          const y = padding.top + innerH - ((value - min) / (max - min)) * innerH
          return (
            <g key={value}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={y}
                y2={y}
                stroke="rgba(255,255,255,0.055)"
                strokeDasharray={value === 100 ? undefined : '3 6'}
              />
              <text x={padding.left - 10} y={y + 3.5} textAnchor="end" fontSize="10" fill="rgba(141,147,170,0.75)">
                {value}
              </text>
            </g>
          )
        })}

        <path d={area} fill={`url(#${gradId}-area)`} />
        <path
          d={line}
          fill="none"
          stroke={`url(#${gradId}-line)`}
          strokeWidth="2.5"
          strokeLinecap="round"
          className="anim-fade"
        />

        {points.map((point, index) => (
          <g
            key={`${point.label}-${index}`}
            onMouseEnter={() => setHover(index)}
            onMouseLeave={() => setHover(null)}
            className="cursor-pointer"
          >
            <circle cx={point.x} cy={point.y} r="16" fill="transparent" />
            <circle
              cx={point.x}
              cy={point.y}
              r={hover === index ? 5.5 : 4}
              fill="#0b0d16"
              stroke={hover === index ? '#e7c68f' : '#0d9488'}
              strokeWidth="2.2"
              className="transition-all duration-200"
            />
            <text
              x={point.x}
              y={height - 10}
              textAnchor="middle"
              fontSize="10"
              fill={hover === index ? '#e7c68f' : 'rgba(141,147,170,0.85)'}
              className="transition-colors"
            >
              {point.label}
            </text>
          </g>
        ))}

        {active && (
          <line
            x1={active.x}
            x2={active.x}
            y1={padding.top}
            y2={padding.top + innerH}
            stroke="rgba(196,181,253,0.25)"
            strokeDasharray="3 4"
          />
        )}
      </svg>

      {active && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border border-line-strong bg-surface-3 px-3 py-1.5 text-center shadow-xl shadow-black/40"
          style={{ left: `${(active.x / width) * 100}%`, top: `${(active.y / height) * 100}%` }}
        >
          <p className="text-[10px] uppercase tracking-wider text-muted">{active.label}</p>
          <p className="font-display text-sm font-semibold text-white">{active.value} pts</p>
        </div>
      )}
    </div>
  )
}

export function Sparkline({
  data,
  className,
  tone = '#0d9488',
}: {
  data: number[]
  className?: string
  tone?: string
}) {
  const width = 96
  const height = 32
  const min = Math.min(...data)
  const max = Math.max(...data)
  const points = data.map((value, index) => {
    const x = (width * index) / Math.max(data.length - 1, 1)
    const y = height - 3 - ((value - min) / Math.max(max - min, 1)) * (height - 8)
    return `${x},${y}`
  })
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={cn('h-8 w-24', className)} aria-hidden>
      <polyline points={points.join(' ')} fill="none" stroke={tone} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
