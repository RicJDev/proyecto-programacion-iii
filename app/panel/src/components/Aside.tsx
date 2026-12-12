import { useMemo, useState } from 'react'
import { navigation } from '../config/navigation'
import { useAuth } from '../context/AuthContext'
import { SidebarSection } from './SidebarSection'
import { SidebarLink } from './SidebarLink'

export function Aside() {
  const { hasPermission } = useAuth()

  const visibleSections = useMemo(
    () =>
      navigation
        .map((section) => ({
          ...section,
          items: section.items.filter((item) =>
            hasPermission(item.permission),
          ),
        }))
        .filter((section) => section.items.length > 0),
    [hasPermission],
  )

  const [openSection, setOpenSection] = useState<string | null>(
    visibleSections[0]?.label ?? null,
  )

  const toggleSection = (label: string) => {
    setOpenSection((current) => (current === label ? null : label))
  }

  return (
    <aside className='w-64 border-r border-border bg-surface-alt p-3'>
      <nav className='flex flex-col gap-2'>
        {visibleSections.map((section) => (
          <SidebarSection
            key={section.label}
            label={section.label}
            isOpen={openSection === section.label}
            onToggle={() => toggleSection(section.label)}
          >
            {section.items.map((item) => (
              <SidebarLink key={item.label} to={item.to}>
                {item.label}
              </SidebarLink>
            ))}
          </SidebarSection>
        ))}
      </nav>
    </aside>
  )
}
