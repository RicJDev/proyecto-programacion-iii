import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { buildPaginationMeta, parseId, parsePagination } from '@utils'
import { formatInventory, include } from './helpers'

export async function getInventory(req: Request, res: Response): Promise<void> {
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

  const healthCenterId = parseId(
    typeof req.query.healthCenterId === 'string'
      ? req.query.healthCenterId
      : undefined,
  )
  const batchId = parseId(
    typeof req.query.batchId === 'string' ? req.query.batchId : undefined,
  )
  const vaccineId = parseId(
    typeof req.query.vaccineId === 'string' ? req.query.vaccineId : undefined,
  )
  const lowStock = parseId(
    typeof req.query.lowStock === 'string' ? req.query.lowStock : undefined,
  )

  const where = {
    ...(healthCenterId ? { idHealthCenter: healthCenterId } : {}),
    ...(batchId ? { idBatch: batchId } : {}),
    ...(vaccineId ? { batch: { idVaccine: vaccineId } } : {}),
    ...(lowStock ? { quantityAvailable: { lte: lowStock } } : {}),
  }

  const [totalItems, inventory] = await prisma.$transaction([
    prisma.inventory.count({ where }),
    prisma.inventory.findMany({
      where,
      include,
      orderBy: [{ idHealthCenter: 'asc' }, { id: 'asc' }],
      skip: (page - 1) * size,
      take: size,
    }),
  ])

  res
    .status(constants.HTTP_STATUS_OK)
    .json(
      ok(
        'Lotes del inventario obtenidos correctamente',
        inventory.map(formatInventory),
        buildPaginationMeta(page, size, totalItems),
      ),
    )
}
