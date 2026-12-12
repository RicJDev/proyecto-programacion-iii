import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { normalizeShipmentStatus } from '../schema'
import { parseId } from '@utils'

export async function deleteShipment(
  req: Request,
  res: Response,
): Promise<void> {
  const id = parseId(req.params.shipmentId)
  if (id === null) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Invalid shipment id',
    })
    return
  }

  const existing = await prisma.shipment.findUnique({
    where: { id },
    select: { id: true, status: true },
  })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Shipment not found',
    })
    return
  }

  if (normalizeShipmentStatus(existing.status) === 'received') {
    res.status(constants.HTTP_STATUS_CONFLICT).json({
      error: 'No se puede eliminar un envío que ya fue recibido',
    })
    return
  }

  await prisma.shipment.delete({ where: { id } })
  res.status(constants.HTTP_STATUS_OK).json({ message: 'Shipment deleted' })
}
