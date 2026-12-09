import { cn, initials } from '@/lib/utils'

const gradients = [
  'from-teal-500 to-cyan-700',
  'from-cyan-500 to-cyan-700',
  'from-amber-400 to-orange-600',
  'from-emerald-500 to-teal-600',
]

export function Avatar({
  name,
  size = 'md',
  className,
  gradient = 0,
  image,
}: {
  name: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
  gradient?: number
  image?: string
}) {
  const sizes = {
    sm: 'size-8 text-[11px]',
    md: 'size-10 text-xs',
    lg: 'size-12 text-sm',
    xl: 'size-16 text-lg',
  }
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br font-semibold tracking-wide text-white ring-1 ring-white/15',
        gradients[gradient % gradients.length],
        sizes[size],
        className,
      )}
    >
      {image ? <img src={image} alt={name} className="size-full object-cover" /> : initials(name)}
    </span>
  )
}
