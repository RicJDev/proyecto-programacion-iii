import { useState } from 'react'
import { navigation } from '../config/navigation'
import { SidebarSection } from './SidebarSection'
import { SidebarLink } from './SidebarLink'

export function Aside() {
  const [openSection, setOpenSection] = useState<string | null>(
    navigation[0]?.label ?? null,
  )

  const toggleSection = (label: string) => {
    setOpenSection((current) => (current === label ? null : label))
  }

  return (
    <aside className='flex flex-col w-64 border-r border-border bg-surface-alt gap-2 p-3'>
      <header className='w-full border-b border-border flex flex-col items-center align-center'>
        <h2 className=''>sinacimn</h2>
      </header>

      <nav className='flex flex-col gap-3'>
        {navigation.map((section) => (
          <SidebarSection
            key={section.label}
            label={section.label}
            isOpen={openSection === section.label}
            onToggle={() => toggleSection(section.label)}
          >
            {section.items.map((item) => (
              <SidebarLink
                key={item.label}
                to={item.to}
              >
                {item.label}
              </SidebarLink>
            ))}
          </SidebarSection>
        ))}
      </nav>
    </aside>
  )
}
