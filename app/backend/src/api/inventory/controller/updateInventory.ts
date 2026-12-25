import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { updateInventorySchema } from '../schema'
import { firstZodError, parseId } from '@utils'
import { formatInventory, include } from './helpers'

export async function updateInventory(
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

  const parsed = updateInventorySchema.safeParse(req.body)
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
    select: { id: true },
  })
  if (!existing) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Inventory not found'))
    return
  }

  const updated = await prisma.inventory.update({
    where: { id },
    data: { quantityAvailable: parsed.data.quantityAvailable },
    include,
  })

  res
    .status(constants.HTTP_STATUS_OK)
    .json(
      ok(
        'Cantidad disponible actualizada correctamente',
        formatInventory(updated),
      ),
    )
}
