import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { parseId } from '@utils'
import { formatShipment, include } from './helpers'

export async function getShipmentById(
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

  const shipment = await prisma.shipment.findUnique({ where: { id }, include })
  if (!shipment) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Shipment not found'))
    return
  }

  res
    .status(constants.HTTP_STATUS_OK)
    .json(ok('Envío obtenido correctamente', formatShipment(shipment)))
}
