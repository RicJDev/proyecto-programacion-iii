import type { NextFunction, Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { failed } from '@utils/response'

function normalize(value: string) {
  return value.trim().toLowerCase()
}

export function hasPermission(...required: string[]) {
  const requiredNorm = required.map(normalize).filter(Boolean)

  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        res
          .status(constants.HTTP_STATUS_UNAUTHORIZED)
          .json(
            failed(
              constants.HTTP_STATUS_UNAUTHORIZED,
              'Token de autenticación requerido',
            ),
          )
        return
      }

      if (requiredNorm.length === 0) {
        next()
        return
      }

      const dbUser = await prisma.user.findUnique({
        where: { id: req.user.sub },
        include: {
          roles: {
            include: { permissions: true },
          },
        },
      })

      if (!dbUser) {
        res
          .status(constants.HTTP_STATUS_UNAUTHORIZED)
          .json(
            failed(
              constants.HTTP_STATUS_UNAUTHORIZED,
              'Token inválido o expirado',
            ),
          )
        return
      }

      const roleNames = dbUser.roles.map((r) => normalize(r.name))
      const permissionNames = dbUser.roles.flatMap((r) =>
        r.permissions.map((p) => normalize(p.name)),
      )
      const granted = new Set([...roleNames, ...permissionNames])

      if (granted.has('admin') || granted.has('administrador')) {
        next()
        return
      }

      const allowed = requiredNorm.some((p) => granted.has(p))
      if (!allowed) {
        res
          .status(constants.HTTP_STATUS_FORBIDDEN)
          .json(
            failed(
              constants.HTTP_STATUS_FORBIDDEN,
              'No tienes permisos para realizar esta acción',
            ),
          )
        return
      }

      next()
    } catch (err) {
      next(err)
    }
  }
}
