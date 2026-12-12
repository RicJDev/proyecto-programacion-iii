export interface NavItem {
  label: string
  to?: string
}

export interface NavSection {
  label: string
  items: NavItem[]
}

export const navigation: NavSection[] = [
  { label: 'Dashboard', items: [{ label: 'Resumen' }, { label: 'Actividad' }] },
  { label: 'Usuarios', items: [{ label: 'Listado' }, { label: 'Roles' }] },
  { label: 'Reportes', items: [{ label: 'Ventas' }, { label: 'Inventario' }] },
  {
    label: 'Configuración',
    items: [{ label: 'General' }, { label: 'Seguridad' }],
  },
]
