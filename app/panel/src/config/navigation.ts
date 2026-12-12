import { PERMISSIONS, type Permission } from '../types/permissions'

export interface NavItem {
  label: string
  permission: Permission
  to?: string
}

export interface NavSection {
  label: string
  items: NavItem[]
}

export const navigation: NavSection[] = [
  {
    label: 'Usuarios',
    items: [
      { label: 'Usuarios', permission: PERMISSIONS.USERS_READ },
      { label: 'Roles y permisos', permission: PERMISSIONS.ROLES_MANAGE },
    ],
  },
  {
    label: 'Territorio',
    items: [
      { label: 'Centros de salud', permission: PERMISSIONS.CENTERS_READ },
    ],
  },
  {
    label: 'Logística',
    items: [{ label: 'Envíos', permission: PERMISSIONS.SHIPMENTS_MANAGE }],
  },
  {
    label: 'Inventario',
    items: [
      { label: 'Existencias', permission: PERMISSIONS.INVENTORY_READ },
      { label: 'Movimientos', permission: PERMISSIONS.INVENTORY_MANAGE },
    ],
  },
  {
    label: 'Certificar',
    items: [
      { label: 'Certificados', permission: PERMISSIONS.CERTIFICATES_ISSUE },
      { label: 'Tarjetas', permission: PERMISSIONS.CARDS_ISSUE },
    ],
  },
  {
    label: 'Atender',
    items: [
      {
        label: 'Inmunización',
        permission: PERMISSIONS.IMMUNIZATIONS_CREATE,
      },
      { label: 'Exámenes', permission: PERMISSIONS.EXAMS_CREATE },
    ],
  },
  {
    label: 'Pacientes',
    items: [
      { label: 'Pacientes', permission: PERMISSIONS.RECIPIENTS_READ },
      {
        label: 'Representaciones',
        permission: PERMISSIONS.REPRESENTATIONS_MANAGE,
      },
    ],
  },
  {
    label: 'Catálogo',
    items: [
      { label: 'Vacunas', permission: PERMISSIONS.VACCINES_MANAGE },
      { label: 'Esquemas', permission: PERMISSIONS.SCHEMES_MANAGE },
    ],
  },
  {
    label: 'Validar',
    items: [
      { label: 'Verificación', permission: PERMISSIONS.CERTIFICATES_VERIFY },
    ],
  },
  {
    label: 'Reporte',
    items: [
      {
        label: 'Nacional',
        permission: PERMISSIONS.REPORTS_NATIONAL,
        to: '/dashboard',
      },
      { label: 'Regional', permission: PERMISSIONS.REPORTS_REGIONAL },
      { label: 'Local', permission: PERMISSIONS.REPORTS_LOCAL },
    ],
  },
]
