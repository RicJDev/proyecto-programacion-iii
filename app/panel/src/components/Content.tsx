import type { PropsWithChildren } from 'react'

interface ContentProps {
  className?: string
}

export function Content({
  children,
  className,
}: PropsWithChildren<ContentProps>) {
  return (
    <main className={`min-w-0 flex-1 overflow-auto p-2 ${className ?? ''}`}>
      <div className='h-full border border-border bg-surface p-4'>
        {children}
      </div>
    </main>
  )
}
