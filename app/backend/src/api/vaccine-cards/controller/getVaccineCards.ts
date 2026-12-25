import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { buildPaginationMeta, parsePagination } from '@utils'
import { cardInclude, formatCardList } from './helpers'

export async function getVaccineCards(
  req: Request,
  res: Response,
): Promise<void> {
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

  const [totalItems, cards] = await prisma.$transaction([
    prisma.vaccineCard.count(),
    prisma.vaccineCard.findMany({
      include: cardInclude,
      orderBy: { id: 'asc' },
      skip: (page - 1) * size,
      take: size,
    }),
  ])

  res
    .status(constants.HTTP_STATUS_OK)
    .json(
      ok(
        'Tarjetas de vacunación obtenidas correctamente',
        cards.map(formatCardList),
        buildPaginationMeta(page, size, totalItems),
      ),
    )
}
