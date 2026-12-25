import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { createShipmentSchema, normalizeShipmentStatus } from '../schema'
import { firstZodError } from '@utils'
import { increaseStock, StockError } from '@services/inventory'
import { formatShipment, include } from './helpers'

export async function createShipment(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = createShipmentSchema.safeParse(req.body)
  if (!parsed.success) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, firstZodError(parsed.error)),
      )
    return
  }

  const status = normalizeShipmentStatus(parsed.data.status ?? 'pending')
  if (!status) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, 'Estatus de envío inválido'),
      )
    return
  }

  const { healthCenterId, orderCode, senderName, date, items } = parsed.data
  const batchIds = items.map((item) => item.batchId)
  if (new Set(batchIds).size !== batchIds.length) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(
          constants.HTTP_STATUS_BAD_REQUEST,
          'No se permiten lotes duplicados en un mismo envío',
        ),
      )
    return
  }

  const [center, batches] = await Promise.all([
    prisma.healthCenter.findUnique({
      where: { id: healthCenterId },
      select: { id: true },
    }),
    prisma.batch.findMany({
      where: { id: { in: batchIds } },
      select: { id: true },
    }),
  ])
  if (!center) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Health center not found'))
    return
  }
  if (batches.length !== batchIds.length) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Batch not found'))
    return
  }

  try {
    const created = await prisma.$transaction(async (tx) => {
      const shipment = await tx.shipment.create({
        data: {
          idCenter: healthCenterId,
          orderCode,
          senderName,
          date: date ?? new Date(),
          status,
          shipmentItems: {
            create: items.map((item) => ({
              idBatch: item.batchId,
              quantity: item.quantity,
            })),
          },
        },
        include,
      })

      if (status === 'received') {
        for (const item of items) {
          await increaseStock(tx, healthCenterId, item.batchId, item.quantity)
        }
      }

      return shipment
    })

    res
      .status(constants.HTTP_STATUS_CREATED)
      .json(ok('Envío creado correctamente', formatShipment(created)))
  } catch (err) {
    if (err instanceof StockError) {
      res.status(err.statusCode).json(failed(err.statusCode, err.message))
      return
    }
    throw err
  }
}
