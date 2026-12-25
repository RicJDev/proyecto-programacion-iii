import { failed } from '@utils/response'
import type { NextFunction, Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '../config/client'

export interface AuthUserPayload {
  sub: number
  email: string
  roles: string[]
}

export interface GeographicScope {
  isNational: boolean
  roles: string[]
  permissions: string[]
  stateIds: number[]
  municipalityIds: number[]
  parishIds: number[]
  healthCenterIds: number[]
}

export interface ScopeParamNames {
  stateId?: string[]
  municipalityId?: string[]
  parishId?: string[]
  healthCenterId?: string[]
}

export interface ScopeOptions {
  /** Permisos RBAC requeridos para acceder al endpoint */
  requiredPermissions?: string[]
  /** Nombres personalizados de parámetros en params/query/body para extraer IDs geográficos */
  paramNames?: ScopeParamNames
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUserPayload
      scope?: GeographicScope
    }
  }
}

const DEFAULT_PARAM_NAMES: Required<ScopeParamNames> = {
  stateId: ['stateId', 'idState', 'id_estado'],
  municipalityId: ['municipalityId', 'idMunicipality', 'id_municipio'],
  parishId: ['parishId', 'idParish', 'id_parroquia'],
  healthCenterId: [
    'healthCenterId',
    'idHealthCenter',
    'idCenter',
    'centerId',
    'id_centro_salud',
  ],
}

const NATIONAL_ROLES = new Set(['admin_maestro', 'ADMIN', 'admin'])

function extractNumericId(req: Request, keys: string[]): number | undefined {
  const sources = [
    req.params as Record<string, unknown> | undefined,
    req.query as Record<string, unknown> | undefined,
    req.body as Record<string, unknown> | undefined,
  ]

  for (const source of sources) {
    if (!source || typeof source !== 'object') continue
    for (const key of keys) {
      const raw = source[key]
      if (raw === undefined || raw === null || raw === '') continue
      const parsed = Number(raw)
      if (Number.isInteger(parsed) && parsed > 0) {
        return parsed
      }
    }
  }

  return undefined
}

async function isStateInScope(
  stateId: number,
  geo: GeographicScope,
): Promise<boolean> {
  return geo.stateIds.includes(stateId)
}

async function isMunicipalityInScope(
  municipalityId: number,
  geo: GeographicScope,
): Promise<boolean> {
  if (geo.municipalityIds.includes(municipalityId)) return true
  if (geo.stateIds.length === 0) return false

  const municipality = await prisma.municipality.findUnique({
    where: { id: municipalityId },
    select: { idState: true },
  })

  return municipality ? geo.stateIds.includes(municipality.idState) : false
}

async function isParishInScope(
  parishId: number,
  geo: GeographicScope,
): Promise<boolean> {
  if (geo.parishIds.includes(parishId)) return true
  if (geo.municipalityIds.length === 0 && geo.stateIds.length === 0) {
    return false
  }

  const parish = await prisma.parish.findUnique({
    where: { id: parishId },
    select: {
      idMunicipality: true,
      municipality: { select: { idState: true } },
    },
  })

  if (!parish) return false

  return (
    geo.municipalityIds.includes(parish.idMunicipality) ||
    geo.stateIds.includes(parish.municipality.idState)
  )
}

async function isHealthCenterInScope(
  healthCenterId: number,
  geo: GeographicScope,
): Promise<boolean> {
  if (geo.healthCenterIds.includes(healthCenterId)) return true
  if (
    geo.parishIds.length === 0 &&
    geo.municipalityIds.length === 0 &&
    geo.stateIds.length === 0
  ) {
    return false
  }

  const center = await prisma.healthCenter.findUnique({
    where: { id: healthCenterId },
    select: {
      idParish: true,
      parish: {
        select: {
          idMunicipality: true,
          municipality: { select: { idState: true } },
        },
      },
    },
  })

  if (!center) return false

  return (
    geo.parishIds.includes(center.idParish) ||
    geo.municipalityIds.includes(center.parish.idMunicipality) ||
    geo.stateIds.includes(center.parish.municipality.idState)
  )
}

/**
 * Construye una cláusula `where` de Prisma para filtrar consultas de `HealthCenter`
 * de acuerdo con el alcance geográfico del usuario autenticado (`req.scope`).
 */
export function buildHealthCenterScopeWhere(geo: GeographicScope) {
  if (geo.isNational) return {}

  const conditions: Record<string, unknown>[] = []

  if (geo.healthCenterIds.length > 0) {
    conditions.push({ id: { in: geo.healthCenterIds } })
  }
  if (geo.parishIds.length > 0) {
    conditions.push({ idParish: { in: geo.parishIds } })
  }
  if (geo.municipalityIds.length > 0) {
    conditions.push({
      parish: { idMunicipality: { in: geo.municipalityIds } },
    })
  }
  if (geo.stateIds.length > 0) {
    conditions.push({
      parish: { municipality: { idState: { in: geo.stateIds } } },
    })
  }

  if (conditions.length === 0) {
    // Usuario sin alcance geográfico asignado: no debe ver ningún centro
    return { id: -1 }
  }

  return { OR: conditions }
}

/**
 * Middleware `scope` para limitar el alcance geográfico (Estado, Municipio,
 * Parroquia y Centro de Salud) de los permisos de un usuario autenticado.
 */
export function scope(options: ScopeOptions = {}) {
  const paramNames: Required<ScopeParamNames> = {
    stateId: options.paramNames?.stateId ?? DEFAULT_PARAM_NAMES.stateId,
    municipalityId:
      options.paramNames?.municipalityId ?? DEFAULT_PARAM_NAMES.municipalityId,
    parishId: options.paramNames?.parishId ?? DEFAULT_PARAM_NAMES.parishId,
    healthCenterId:
      options.paramNames?.healthCenterId ?? DEFAULT_PARAM_NAMES.healthCenterId,
  }

  return async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = req.user?.sub

      if (!userId) {
        res
          .status(constants.HTTP_STATUS_UNAUTHORIZED)
          .json(
            failed(
              constants.HTTP_STATUS_UNAUTHORIZED,
              'Usuario no autenticado para evaluar el alcance geográfico',
            ),
          )
        return
      }

      const dbUser = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          roles: {
            include: { permissions: true },
          },
          states: { select: { id: true } },
          municipalities: { select: { id: true } },
          parishes: { select: { id: true } },
          healthCenters: { select: { id: true } },
        },
      })

      if (!dbUser) {
        res
          .status(constants.HTTP_STATUS_UNAUTHORIZED)
          .json(
            failed(
              constants.HTTP_STATUS_UNAUTHORIZED,
              'Usuario no encontrado en el sistema',
            ),
          )
        return
      }

      const roleNames = dbUser.roles.map((role) => role.name)
      const permissionNames = Array.from(
        new Set(
          dbUser.roles.flatMap((role) =>
            role.permissions.map((perm) => perm.name),
          ),
        ),
      )

      // 1. Validar permisos RBAC requeridos (si se especificaron)
      if (
        options.requiredPermissions &&
        options.requiredPermissions.length > 0
      ) {
        const missingPermissions = options.requiredPermissions.filter(
          (perm) => !permissionNames.includes(perm),
        )

        if (missingPermissions.length > 0) {
          res
            .status(constants.HTTP_STATUS_FORBIDDEN)
            .json(
              failed(
                constants.HTTP_STATUS_FORBIDDEN,
                'No posee los permisos requeridos para esta operación',
              ),
            )
          return
        }
      }

      // 2. Determinar el alcance geográfico del usuario
      const isNational =
        roleNames.some((role) => NATIONAL_ROLES.has(role)) ||
        permissionNames.includes('reports:national')

      const geoScope: GeographicScope = {
        isNational,
        roles: roleNames,
        permissions: permissionNames,
        stateIds: dbUser.states.map((s) => s.id),
        municipalityIds: dbUser.municipalities.map((m) => m.id),
        parishIds: dbUser.parishes.map((p) => p.id),
        healthCenterIds: dbUser.healthCenters.map((c) => c.id),
      }

      req.scope = geoScope

      // 3. Si es autoridad nacional, no aplican restricciones territoriales
      if (geoScope.isNational) {
        next()
        return
      }

      // 4. Validar cualquier identificador geográfico recibido en params, query o body
      const targetStateId = extractNumericId(req, paramNames.stateId)
      const targetMunicipalityId = extractNumericId(
        req,
        paramNames.municipalityId,
      )
      const targetParishId = extractNumericId(req, paramNames.parishId)
      const targetHealthCenterId = extractNumericId(
        req,
        paramNames.healthCenterId,
      )

      if (
        targetStateId !== undefined &&
        !(await isStateInScope(targetStateId, geoScope))
      ) {
        res
          .status(constants.HTTP_STATUS_FORBIDDEN)
          .json(
            failed(
              constants.HTTP_STATUS_FORBIDDEN,
              'Acceso denegado: el estado solicitado está fuera de su alcance geográfico',
            ),
          )
        return
      }

      if (
        targetMunicipalityId !== undefined &&
        !(await isMunicipalityInScope(targetMunicipalityId, geoScope))
      ) {
        res
          .status(constants.HTTP_STATUS_FORBIDDEN)
          .json(
            failed(
              constants.HTTP_STATUS_FORBIDDEN,
              'Acceso denegado: el municipio solicitado está fuera de su alcance geográfico',
            ),
          )
        return
      }

      if (
        targetParishId !== undefined &&
        !(await isParishInScope(targetParishId, geoScope))
      ) {
        res
          .status(constants.HTTP_STATUS_FORBIDDEN)
          .json(
            failed(
              constants.HTTP_STATUS_FORBIDDEN,
              'Acceso denegado: la parroquia solicitada está fuera de su alcance geográfico',
            ),
          )
        return
      }

      if (
        targetHealthCenterId !== undefined &&
        !(await isHealthCenterInScope(targetHealthCenterId, geoScope))
      ) {
        res
          .status(constants.HTTP_STATUS_FORBIDDEN)
          .json(
            failed(
              constants.HTTP_STATUS_FORBIDDEN,
              'Acceso denegado: el centro de salud solicitado está fuera de su alcance geográfico',
            ),
          )
        return
      }

      next()
    } catch (error) {
      next(error)
    }
  }
}
