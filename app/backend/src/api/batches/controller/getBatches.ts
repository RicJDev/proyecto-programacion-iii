import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { buildPaginationMeta, parseId, parsePagination } from '@utils'
import { formatBatch, include } from './helpers'

export async function getBatches(req: Request, res: Response): Promise<void> {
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

  const vaccineId = parseId(
    typeof req.query.vaccineId === 'string' ? req.query.vaccineId : undefined,
  )
  const expiringBeforeRaw =
    typeof req.query.expiringBefore === 'string' ? req.query.expiringBefore : ''
  const expiringBefore = expiringBeforeRaw ? new Date(expiringBeforeRaw) : null
  if (expiringBefore && Number.isNaN(expiringBefore.getTime())) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, 'expiringBefore inválido'),
      )
    return
  }

  const where = {
    ...(vaccineId ? { idVaccine: vaccineId } : {}),
    ...(expiringBefore ? { expirationDate: { lte: expiringBefore } } : {}),
  }

  const [totalItems, batches] = await prisma.$transaction([
    prisma.batch.count({ where }),
    prisma.batch.findMany({
      where,
      include,
      orderBy: { expirationDate: 'asc' },
      skip: (page - 1) * size,
      take: size,
    }),
  ])

  res
    .status(constants.HTTP_STATUS_OK)
    .json(
      ok(
        'Lotes obtenidos correctamente',
        batches.map(formatBatch),
        buildPaginationMeta(page, size, totalItems),
      ),
    )
}
