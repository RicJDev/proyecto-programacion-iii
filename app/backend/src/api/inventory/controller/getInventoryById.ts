import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { parseId } from '@utils'
import { formatInventory, include } from './helpers'

export async function getInventoryById(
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

  const inventory = await prisma.inventory.findUnique({
    where: { id },
    include,
  })
  if (!inventory) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Inventory not found'))
    return
  }

  res
    .status(constants.HTTP_STATUS_OK)
    .json(
      ok(
        'Lote del inventario obtenido correctamente',
        formatInventory(inventory),
      ),
    )
}
