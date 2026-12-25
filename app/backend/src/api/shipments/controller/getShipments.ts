import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { normalizeShipmentStatus } from '../schema'
import { buildPaginationMeta, parseId, parsePagination } from '@utils'
import { formatShipment, include } from './helpers'

export async function getShipments(req: Request, res: Response): Promise<void> {
  const pagination = parsePagination(req.query)
  if (!pagination) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(
          constants.HTTP_STATUS_BAD_REQUEST,
          'Parámetros de paginación inválidos',
        ),
      )
    return
  }
  const { page, size } = pagination

  const healthCenterId = parseId(
    typeof req.query.healthCenterId === 'string'
      ? req.query.healthCenterId
      : undefined,
  )
  const statusRaw =
    typeof req.query.status === 'string' ? req.query.status : undefined
  const status = statusRaw ? normalizeShipmentStatus(statusRaw) : null
  if (statusRaw && !status) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, 'Estatus de envío inválido'),
      )
    return
  }

  const where = {
    ...(healthCenterId ? { idCenter: healthCenterId } : {}),
    ...(status ? { status } : {}),
  }

  const [totalItems, shipments] = await prisma.$transaction([
    prisma.shipment.count({ where }),
    prisma.shipment.findMany({
      where,
      include,
      orderBy: { date: 'desc' },
      skip: (page - 1) * size,
      take: size,
    }),
  ])

  res
    .status(constants.HTTP_STATUS_OK)
    .json(
      ok(
        'Envíos obtenidos correctamente',
        shipments.map(formatShipment),
        buildPaginationMeta(page, size, totalItems),
      ),
    )
}
