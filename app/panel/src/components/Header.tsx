import type { ReactNode } from 'react'

interface HeaderProps {
  title?: string
  userName?: string
  actions?: ReactNode
}

export function Header({
  title = 'Panel Administrativo',
  userName = 'Usuario',
  actions,
}: HeaderProps) {
  return (
    <header className='flex h-14 w-full items-center justify-between border-b border-border bg-surface px-4'>
      <div className='text-sm font-semibold tracking-wide text-surface-text'>
        {title}
      </div>
      <div className='flex items-center gap-3'>
        {actions}
        <span className='text-xs text-text-muted'>{userName}</span>
      </div>
    </header>
  )
}
