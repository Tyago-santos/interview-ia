import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export function Field({
  label,
  hint,
  error,
  children,
  className,
  htmlFor,
}: {
  label?: string
  hint?: string
  error?: string
  children: ReactNode
  className?: string
  htmlFor?: string
}) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="label">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-xs text-rose-300">{error}</p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-muted/80">{hint}</p>
      )}
    </div>
  )
}

export function Input({
  className,
  leading,
  trailing,
  invalid,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  leading?: ReactNode
  trailing?: ReactNode
  invalid?: boolean
}) {
  if (leading || trailing) {
    return (
      <div className="relative">
        {leading && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">
            {leading}
          </span>
        )}
        <input
          className={cn(
            'input',
            Boolean(leading) && 'pl-10',
            Boolean(trailing) && 'pr-10',
            invalid && 'border-danger/50 focus:border-danger/60',
            className,
          )}
          {...props}
        />
        {trailing && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted">{trailing}</span>
        )}
      </div>
    )
  }
  return <input className={cn('input', invalid && 'border-danger/50', className)} {...props} />
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn('input min-h-[110px] resize-y leading-relaxed', className)} {...props} />
}

export function Select({
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn('input appearance-none bg-no-repeat pr-9', className)} {...props}>
      {children}
    </select>
  )
}
