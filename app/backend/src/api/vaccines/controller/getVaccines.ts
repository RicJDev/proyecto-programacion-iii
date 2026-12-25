import { ok, failed } from '@utils/response'
import type { Request, Response } from 'express'
import { prisma } from '@config'
import { constants } from 'node:http2'
import { buildPaginationMeta, parsePagination } from '@utils'

export async function getVaccines(req: Request, res: Response) {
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

  const [totalItems, vaccines] = await prisma.$transaction([
    prisma.vaccine.count(),
    prisma.vaccine.findMany({
      orderBy: {
        id: 'desc',
      },
      skip: (page - 1) * size,
      take: size,
    }),
  ])

  res
    .status(constants.HTTP_STATUS_OK)
    .json(
      ok(
        'Vacunas obtenidas correctamente',
        vaccines,
        buildPaginationMeta(page, size, totalItems),
      ),
    )
}
