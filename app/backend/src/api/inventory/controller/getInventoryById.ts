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
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Invalid inventory id',
    })
    return
  }

  const inventory = await prisma.inventory.findUnique({ where: { id }, include })
  if (!inventory) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Inventory not found',
    })
    return
  }

  res.status(constants.HTTP_STATUS_OK).json(formatInventory(inventory))
}
