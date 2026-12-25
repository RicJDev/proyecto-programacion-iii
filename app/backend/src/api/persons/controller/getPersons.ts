import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { buildPaginationMeta, parsePagination } from '@utils'
import { formatPerson } from './helpers'

export async function getPersons(req: Request, res: Response): Promise<void> {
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

  const [totalItems, persons] = await prisma.$transaction([
    prisma.person.count(),
    prisma.person.findMany({
      orderBy: { id: 'asc' },
      skip: (page - 1) * size,
      take: size,
    }),
  ])

  res
    .status(constants.HTTP_STATUS_OK)
    .json(
      ok(
        'Personas obtenidas correctamente',
        persons.map(formatPerson),
        buildPaginationMeta(page, size, totalItems),
      ),
    )
}
