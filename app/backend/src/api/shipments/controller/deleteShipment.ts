import { ok, failed } from '@utils/response'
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
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(failed(constants.HTTP_STATUS_BAD_REQUEST, 'Invalid shipment id'))
    return
  }

  const existing = await prisma.shipment.findUnique({
    where: { id },
    select: { id: true, status: true },
  })
  if (!existing) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Shipment not found'))
    return
  }

  if (normalizeShipmentStatus(existing.status) === 'received') {
    res
      .status(constants.HTTP_STATUS_CONFLICT)
      .json(
        failed(
          constants.HTTP_STATUS_CONFLICT,
          'No se puede eliminar un envío que ya fue recibido',
        ),
      )
    return
  }

  await prisma.shipment.delete({ where: { id } })
  res
    .status(constants.HTTP_STATUS_OK)
    .json(ok('Envío eliminado correctamente', null))
}
