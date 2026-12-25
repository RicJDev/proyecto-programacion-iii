import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { buildPaginationMeta, parsePagination } from '@utils'
import { formatUser } from './helpers'

export async function getUsers(req: Request, res: Response): Promise<void> {
  const pagination = parsePagination(req.query)
  if (!pagination) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(
          constants.HTTP_STATUS_BAD_REQUEST,
          'Parámetros de paginación inválidos',
        ),
      )
    return
  }
  const { page, size } = pagination

  const [totalItems, users] = await prisma.$transaction([
    prisma.user.count(),
    prisma.user.findMany({
      include: { roles: true },
      orderBy: { id: 'asc' },
      skip: (page - 1) * size,
      take: size,
    }),
  ])

  res
    .status(constants.HTTP_STATUS_OK)
    .json(
      ok(
        'Usuarios obtenidos correctamente',
        users.map(formatUser),
        buildPaginationMeta(page, size, totalItems),
      ),
    )
}
