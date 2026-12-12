import type { ReactNode } from 'react'

interface SidebarSectionProps {
  label: string
  isOpen: boolean
  onToggle: () => void
  children: ReactNode
}

export function SidebarSection({
  label,
  isOpen,
  onToggle,
  children,
}: SidebarSectionProps) {
  return (
    <div className='border border-border bg-surface'>
      <button
        type='button'
        onClick={onToggle}
        aria-expanded={isOpen}
        className='flex w-full items-center justify-between px-3 py-2 text-left text-sm font-medium text-surface-text hover:bg-primary-soft'
      >
        <span>{label}</span>
        <span className='text-xs text-text-muted' aria-hidden='true'>
          {isOpen ? '−' : '+'}
        </span>
      </button>

      {isOpen && (
        <div className='flex flex-col border-t border-border'>{children}</div>
      )}
    </div>
  )
}
