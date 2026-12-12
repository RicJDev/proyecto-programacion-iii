import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { normalizeShipmentStatus } from '../schema'
import { parseId } from '@utils'
import { formatShipment, include } from './helpers'

export async function getShipments(req: Request, res: Response): Promise<void> {
  const healthCenterId = parseId(
    typeof req.query.healthCenterId === 'string'
      ? req.query.healthCenterId
      : undefined,
  )
  const statusRaw =
    typeof req.query.status === 'string' ? req.query.status : undefined
  const status = statusRaw ? normalizeShipmentStatus(statusRaw) : null
  if (statusRaw && !status) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Estatus de envío inválido',
    })
    return
  }

  const shipments = await prisma.shipment.findMany({
    where: {
      ...(healthCenterId ? { idCenter: healthCenterId } : {}),
      ...(status ? { status } : {}),
    },
    include,
    orderBy: { date: 'desc' },
  })

  res.status(constants.HTTP_STATUS_OK).json(shipments.map(formatShipment))
}
