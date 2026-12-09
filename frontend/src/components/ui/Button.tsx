import { Loader2 } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Variant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger' | 'soft'
type Size = 'sm' | 'md' | 'lg' | 'icon'

const base =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-brand/50 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-50 active:scale-[0.985]'

const variants: Record<Variant, string> = {
  primary:
    'bg-gradient-to-r from-brand to-cyan-700 text-white shadow-lg shadow-brand/25 hover:brightness-110 hover:shadow-brand/35',
  secondary:
    'border border-line-strong bg-white/[0.06] text-slate-100 hover:bg-white/[0.1] hover:border-white/20',
  ghost: 'text-slate-300 hover:bg-white/[0.06] hover:text-white',
  outline: 'border border-brand/40 bg-brand/5 text-brand-soft hover:bg-brand/10 hover:border-brand/60',
  danger: 'border border-danger/25 bg-danger/10 text-rose-300 hover:bg-danger/15',
  soft: 'bg-brand/12 text-brand-soft hover:bg-brand/20',
}

const sizes: Record<Size, string> = {
  sm: 'h-9 px-3.5 text-[13px]',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-[15px]',
  icon: 'size-10 p-0',
}

export function buttonStyles(variant: Variant = 'primary', size: Size = 'md', className?: string) {
  return cn(base, variants[variant], sizes[size], className)
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  loading?: boolean
  children?: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={buttonStyles(variant, size, className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  )
}
