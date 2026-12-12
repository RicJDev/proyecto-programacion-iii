import type { InputHTMLAttributes } from 'react'
import { cn } from '../../lib/cn'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
}

export function Input({ label, error, id, className, ...rest }: InputProps) {
  const inputId = id ?? `input-${label.toLowerCase().replace(/\s+/g, '-')}`

  return (
    <label htmlFor={inputId} className='flex flex-col gap-1'>
      <span className='text-xs font-semibold uppercase tracking-wider text-text-muted'>
        {label}
      </span>
      <input
        id={inputId}
        className={cn(
          'h-10 w-full border border-border-strong bg-surface px-3 text-sm text-surface-text outline-none transition-colors placeholder:text-text-muted focus:border-primary disabled:cursor-not-allowed disabled:opacity-50',
          error && 'border-danger',
          className,
        )}
        aria-invalid={error ? true : undefined}
        {...rest}
      />
      {error ? <span className='text-xs text-danger'>{error}</span> : null}
    </label>
  )
}
