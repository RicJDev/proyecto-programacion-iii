import type { ReactNode } from 'react'
import { NavLink } from 'react-router'

interface SidebarLinkProps {
  children: ReactNode
  to?: string
  onClick?: () => void
}

const linkClassName =
  'px-4 py-2 text-left text-sm text-text-muted hover:bg-bg hover:text-surface-text'

export function SidebarLink({ children, to, onClick }: SidebarLinkProps) {
  if (to) {
    return (
      <NavLink to={to} className={linkClassName}>
        {children}
      </NavLink>
    )
  }

  return (
    <button type='button' onClick={onClick} className={linkClassName}>
      {children}
    </button>
  )
}
