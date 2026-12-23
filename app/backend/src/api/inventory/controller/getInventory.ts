import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { parseId } from '@utils'
import { formatInventory, include } from './helpers'

export async function getInventory(req: Request, res: Response): Promise<void> {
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

  const inventory = await prisma.inventory.findMany({
    where: {
      ...(healthCenterId ? { idHealthCenter: healthCenterId } : {}),
      ...(batchId ? { idBatch: batchId } : {}),
      ...(vaccineId ? { batch: { idVaccine: vaccineId } } : {}),
      ...(lowStock ? { quantityAvailable: { lte: lowStock } } : {}),
    },
    include,
    orderBy: [{ idHealthCenter: 'asc' }, { id: 'asc' }],
  })

  res.status(constants.HTTP_STATUS_OK).json(inventory.map(formatInventory))
}
