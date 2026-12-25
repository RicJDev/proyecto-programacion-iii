import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { parseId } from '@utils'

export async function deleteBatch(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.batchId)
  if (id === null) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(failed(constants.HTTP_STATUS_BAD_REQUEST, 'Invalid batch id'))
    return
  }

  const existing = await prisma.batch.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Batch not found'))
    return
  }

  const [inventories, shipmentItems, immunizations] = await Promise.all([
    prisma.inventory.count({ where: { idBatch: id } }),
    prisma.shipmentItem.count({ where: { idBatch: id } }),
    prisma.immunization.count({ where: { idBatch: id } }),
  ])
  if (inventories + shipmentItems + immunizations > 0) {
    res
      .status(constants.HTTP_STATUS_CONFLICT)
      .json(
        failed(
          constants.HTTP_STATUS_CONFLICT,
          'Batch is referenced by inventory, shipments or immunizations',
        ),
      )
    return
  }

  await prisma.batch.delete({ where: { id } })
  res
    .status(constants.HTTP_STATUS_OK)
    .json(ok('Lote eliminado correctamente', null))
}
