import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { normalizeShipmentStatus, updateShipmentSchema } from '../schema'
import { firstZodError, parseId } from '@utils'
import { increaseStock, StockError } from '@services/inventory'
import { formatShipment, include } from './helpers'

export async function updateShipment(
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

  const parsed = updateShipmentSchema.safeParse(req.body)
  if (!parsed.success) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, firstZodError(parsed.error)),
      )
    return
  }

  const existing = await prisma.shipment.findUnique({
    where: { id },
    include,
  })
  if (!existing) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Shipment not found'))
    return
  }

  const currentStatus = normalizeShipmentStatus(existing.status) ?? 'pending'
  const nextStatus = parsed.data.status
    ? normalizeShipmentStatus(parsed.data.status)
    : null
  if (parsed.data.status && !nextStatus) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, 'Estatus de envío inválido'),
      )
    return
  }

  if (currentStatus === 'received' && nextStatus && nextStatus !== 'received') {
    res
      .status(constants.HTTP_STATUS_CONFLICT)
      .json(
        failed(
          constants.HTTP_STATUS_CONFLICT,
          'No se puede modificar un envío que ya fue recibido',
        ),
      )
    return
  }

  const shouldApplyStock =
    nextStatus === 'received' && currentStatus !== 'received'

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const shipment = await tx.shipment.update({
        where: { id },
        data: {
          ...(parsed.data.orderCode
            ? { orderCode: parsed.data.orderCode }
            : {}),
          ...(parsed.data.senderName
            ? { senderName: parsed.data.senderName }
            : {}),
          ...(parsed.data.date ? { date: parsed.data.date } : {}),
          ...(nextStatus ? { status: nextStatus } : {}),
        },
        include,
      })

      if (shouldApplyStock) {
        for (const item of existing.shipmentItems) {
          await increaseStock(
            tx,
            existing.idCenter,
            item.idBatch,
            item.quantity,
          )
        }
      }

      return shipment
    })

    res
      .status(constants.HTTP_STATUS_OK)
      .json(ok('Envío actualizado correctamente', formatShipment(updated)))
  } catch (err) {
    if (err instanceof StockError) {
      res.status(err.statusCode).json(failed(err.statusCode, err.message))
      return
    }
    throw err
  }
}
