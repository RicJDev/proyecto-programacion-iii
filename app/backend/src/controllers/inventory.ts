import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '../config/client'
import {
  adjustInventorySchema,
  createInventorySchema,
  updateInventorySchema,
} from '../schemas/inventory.schema'
import { adjustStock, StockError } from '../services/inventory'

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

function formatDate(date: Date) {
  return date.toISOString().slice(0, 10)
}

function formatInventory(inventory: any) {
  return {
    id: inventory.id,
    healthCenterId: inventory.idHealthCenter,
    healthCenter: inventory.healthCenter
      ? { id: inventory.healthCenter.id, name: inventory.healthCenter.name }
      : undefined,
    batchId: inventory.idBatch,
    batch: inventory.batch
      ? {
          id: inventory.batch.id,
          lotNumber: inventory.batch.lotNumber,
          expirationDate: formatDate(inventory.batch.expirationDate),
          vaccine: inventory.batch.vaccine
            ? {
                id: inventory.batch.vaccine.id,
                name: inventory.batch.vaccine.name,
                type: inventory.batch.vaccine.type,
              }
            : undefined,
        }
      : undefined,
    quantityAvailable: inventory.quantityAvailable,
  }
}

const include = {
  healthCenter: true,
  batch: { include: { vaccine: true } },
} as const

export async function getInventory(req: Request, res: Response): Promise<void> {
  const healthCenterId = parseId(
    typeof req.query.healthCenterId === 'string'
      ? req.query.healthCenterId
      : undefined,
  )
  const batchId = parseId(
    typeof req.query.batchId === 'string' ? req.query.batchId : undefined,
  )
  const vaccineId = parseId(
    typeof req.query.vaccineId === 'string' ? req.query.vaccineId : undefined,
  )
  const lowStock = parseId(
    typeof req.query.lowStock === 'string' ? req.query.lowStock : undefined,
  )

  const inventory = await prisma.inventory.findMany({
    where: {
      ...(healthCenterId ? { idHealthCenter: healthCenterId } : {}),
      ...(batchId ? { idBatch: batchId } : {}),
      ...(vaccineId ? { batch: { idVaccine: vaccineId } } : {}),
      ...(lowStock ? { quantityAvailable: { lte: lowStock } } : {}),
    },
    include,
    orderBy: [{ idHealthCenter: 'asc' }, { id: 'asc' }],
  })

  res.status(constants.HTTP_STATUS_OK).json(inventory.map(formatInventory))
}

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

export async function createInventory(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = createInventorySchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const { healthCenterId, batchId, quantityAvailable } = parsed.data
  const [center, batch] = await Promise.all([
    prisma.healthCenter.findUnique({
      where: { id: healthCenterId },
      select: { id: true },
    }),
    prisma.batch.findUnique({ where: { id: batchId }, select: { id: true } }),
  ])
  if (!center) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json({ error: 'Health center not found' })
    return
  }
  if (!batch) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({ error: 'Batch not found' })
    return
  }

  const created = await prisma.inventory.upsert({
    where: { idHealthCenter_idBatch: { idHealthCenter: healthCenterId, idBatch: batchId } },
    update: { quantityAvailable },
    create: {
      idHealthCenter: healthCenterId,
      idBatch: batchId,
      quantityAvailable,
    },
    include,
  })

  res.status(constants.HTTP_STATUS_CREATED).json(formatInventory(created))
}

export async function updateInventory(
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

  const parsed = updateInventorySchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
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

  const updated = await prisma.inventory.update({
    where: { id },
    data: { quantityAvailable: parsed.data.quantityAvailable },
    include,
  })

  res.status(constants.HTTP_STATUS_OK).json(formatInventory(updated))
}

export async function adjustInventory(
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

  const parsed = adjustInventorySchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const existing = await prisma.inventory.findUnique({
    where: { id },
    select: { id: true, idHealthCenter: true, idBatch: true },
  })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Inventory not found',
    })
    return
  }

  try {
    await prisma.$transaction(async (tx) => {
      await adjustStock(
        tx,
        existing.idHealthCenter,
        existing.idBatch,
        parsed.data.delta,
      )
    })
  } catch (err) {
    if (err instanceof StockError) {
      res.status(err.statusCode).json({ error: err.message })
      return
    }
    throw err
  }

  const updated = await prisma.inventory.findUnique({ where: { id }, include })
  res.status(constants.HTTP_STATUS_OK).json(formatInventory(updated))
}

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
