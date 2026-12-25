import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { adjustInventorySchema } from '../schema'
import { firstZodError, parseId } from '@utils'
import { adjustStock, StockError } from '@services/inventory'
import { formatInventory, include } from './helpers'

export async function adjustInventory(
  req: Request,
  res: Response,
): Promise<void> {
  const id = parseId(req.params.inventoryId)
  if (id === null) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(failed(constants.HTTP_STATUS_BAD_REQUEST, 'Invalid inventory id'))
    return
  }

  const parsed = adjustInventorySchema.safeParse(req.body)
  if (!parsed.success) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, firstZodError(parsed.error)),
      )
    return
  }

  const existing = await prisma.inventory.findUnique({
    where: { id },
    select: { id: true, idHealthCenter: true, idBatch: true },
  })
  if (!existing) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Inventory not found'))
    return
  }

  try {
    await prisma.$transaction(async (tx) => {
      await adjustStock(
        tx,
        existing.idHealthCenter,
        existing.idBatch,
        parsed.data.delta,
      )
    })
  } catch (err) {
    if (err instanceof StockError) {
      res.status(err.statusCode).json(failed(err.statusCode, err.message))
      return
    }
    throw err
  }

  const updated = await prisma.inventory.findUnique({ where: { id }, include })
  res
    .status(constants.HTTP_STATUS_OK)
    .json(ok('Inventario ajustado correctamente', formatInventory(updated)))
}
