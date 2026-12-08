import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '../config/client'
import {
  createShipmentSchema,
  normalizeShipmentStatus,
  updateShipmentSchema,
} from '../schemas/shipment.schema'
import { increaseStock, StockError } from '../services/inventory'

function firstZodError(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? 'Datos inválidos'
}

function parseId(raw: string | string[] | undefined) {
  const value = Array.isArray(raw) ? raw[0] : raw
  if (value === undefined) return null
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) return null
  return id
}

function formatShipment(shipment: any) {
  return {
    id: shipment.id,
    healthCenterId: shipment.idCenter,
    healthCenter: shipment.healthCenter
      ? { id: shipment.healthCenter.id, name: shipment.healthCenter.name }
      : undefined,
    orderCode: shipment.orderCode,
    senderName: shipment.senderName,
    date: shipment.date.toISOString(),
    status: shipment.status,
    items: (shipment.shipmentItems ?? []).map((item: any) => ({
      id: item.id,
      batchId: item.idBatch,
      lotNumber: item.batch?.lotNumber,
      vaccine: item.batch?.vaccine
        ? {
            id: item.batch.vaccine.id,
            name: item.batch.vaccine.name,
            type: item.batch.vaccine.type,
          }
        : undefined,
      quantity: item.quantity,
    })),
  }
}

const include = {
  healthCenter: true,
  shipmentItems: { include: { batch: { include: { vaccine: true } } } },
} as const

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

export async function getShipmentById(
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

  const shipment = await prisma.shipment.findUnique({ where: { id }, include })
  if (!shipment) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Shipment not found',
    })
    return
  }

  res.status(constants.HTTP_STATUS_OK).json(formatShipment(shipment))
}

export async function createShipment(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = createShipmentSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const status = normalizeShipmentStatus(parsed.data.status ?? 'pending')
  if (!status) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Estatus de envío inválido',
    })
    return
  }

  const { healthCenterId, orderCode, senderName, date, items } = parsed.data
  const batchIds = items.map((item) => item.batchId)
  if (new Set(batchIds).size !== batchIds.length) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'No se permiten lotes duplicados en un mismo envío',
    })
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
      .json({ error: 'Health center not found' })
    return
  }
  if (batches.length !== batchIds.length) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({ error: 'Batch not found' })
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

    res.status(constants.HTTP_STATUS_CREATED).json(formatShipment(created))
  } catch (err) {
    if (err instanceof StockError) {
      res.status(err.statusCode).json({ error: err.message })
      return
    }
    throw err
  }
}

export async function updateShipment(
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

  const parsed = updateShipmentSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const existing = await prisma.shipment.findUnique({
    where: { id },
    include,
  })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Shipment not found',
    })
    return
  }

  const currentStatus = normalizeShipmentStatus(existing.status) ?? 'pending'
  const nextStatus = parsed.data.status
    ? normalizeShipmentStatus(parsed.data.status)
    : null
  if (parsed.data.status && !nextStatus) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Estatus de envío inválido',
    })
    return
  }

  if (currentStatus === 'received' && nextStatus && nextStatus !== 'received') {
    res.status(constants.HTTP_STATUS_CONFLICT).json({
      error: 'No se puede modificar un envío que ya fue recibido',
    })
    return
  }

  const shouldApplyStock =
    nextStatus === 'received' && currentStatus !== 'received'

  try {
    const updated = await prisma.$transaction(async (tx) => {
      const shipment = await tx.shipment.update({
        where: { id },
        data: {
          ...(parsed.data.orderCode ? { orderCode: parsed.data.orderCode } : {}),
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
          await increaseStock(tx, existing.idCenter, item.idBatch, item.quantity)
        }
      }

      return shipment
    })

    res.status(constants.HTTP_STATUS_OK).json(formatShipment(updated))
  } catch (err) {
    if (err instanceof StockError) {
      res.status(err.statusCode).json({ error: err.message })
      return
    }
    throw err
  }
}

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
