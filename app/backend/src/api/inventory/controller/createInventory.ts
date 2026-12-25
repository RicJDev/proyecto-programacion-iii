import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { createInventorySchema } from '../schema'
import { firstZodError } from '@utils'
import { formatInventory, include } from './helpers'

export async function createInventory(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = createInventorySchema.safeParse(req.body)
  if (!parsed.success) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, firstZodError(parsed.error)),
      )
    return
  }

  const { healthCenterId, batchId, quantityAvailable } = parsed.data
  const [center, batch] = await Promise.all([
    prisma.healthCenter.findUnique({
      where: { id: healthCenterId },
      select: { id: true },
    }),
    prisma.batch.findUnique({ where: { id: batchId }, select: { id: true } }),
  ])
  if (!center) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Health center not found'))
    return
  }
  if (!batch) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Batch not found'))
    return
  }

  const created = await prisma.inventory.upsert({
    where: {
      idHealthCenter_idBatch: {
        idHealthCenter: healthCenterId,
        idBatch: batchId,
      },
    },
    update: { quantityAvailable },
    create: {
      idHealthCenter: healthCenterId,
      idBatch: batchId,
      quantityAvailable,
    },
    include,
  })

  res
    .status(constants.HTTP_STATUS_CREATED)
    .json(
      ok('Lote agregado al inventario correctamente', formatInventory(created)),
    )
}
