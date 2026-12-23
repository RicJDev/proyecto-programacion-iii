import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { parseId } from '@utils'

export async function deleteInventory(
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

  const existing = await prisma.inventory.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Inventory not found',
    })
    return
  }

  await prisma.inventory.delete({ where: { id } })
  res.status(constants.HTTP_STATUS_OK).json({ message: 'Inventory deleted' })
}
