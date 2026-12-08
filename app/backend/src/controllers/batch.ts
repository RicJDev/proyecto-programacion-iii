import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '../config/client'
import { createBatchSchema, updateBatchSchema } from '../schemas/batch.schema'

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

function formatBatch(batch: any) {
  return {
    id: batch.id,
    vaccineId: batch.idVaccine,
    vaccine: batch.vaccine
      ? {
          id: batch.vaccine.id,
          name: batch.vaccine.name,
          type: batch.vaccine.type,
        }
      : undefined,
    lotNumber: batch.lotNumber,
    expirationDate: formatDate(batch.expirationDate),
  }
}

const include = { vaccine: true } as const

export async function getBatches(req: Request, res: Response): Promise<void> {
  const vaccineId = parseId(
    typeof req.query.vaccineId === 'string' ? req.query.vaccineId : undefined,
  )
  const expiringBeforeRaw =
    typeof req.query.expiringBefore === 'string' ? req.query.expiringBefore : ''
  const expiringBefore = expiringBeforeRaw ? new Date(expiringBeforeRaw) : null
  if (expiringBefore && Number.isNaN(expiringBefore.getTime())) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'expiringBefore inválido',
    })
    return
  }

  const batches = await prisma.batch.findMany({
    where: {
      ...(vaccineId ? { idVaccine: vaccineId } : {}),
      ...(expiringBefore ? { expirationDate: { lte: expiringBefore } } : {}),
    },
    include,
    orderBy: { expirationDate: 'asc' },
  })

  res.status(constants.HTTP_STATUS_OK).json(batches.map(formatBatch))
}

export async function getBatchById(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.batchId)
  if (id === null) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({ error: 'Invalid batch id' })
    return
  }

  const batch = await prisma.batch.findUnique({ where: { id }, include })
  if (!batch) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({ error: 'Batch not found' })
    return
  }

  res.status(constants.HTTP_STATUS_OK).json(formatBatch(batch))
}

export async function createBatch(req: Request, res: Response): Promise<void> {
  const parsed = createBatchSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const { vaccineId, lotNumber, expirationDate } = parsed.data
  const vaccine = await prisma.vaccine.findUnique({
    where: { id: vaccineId },
    select: { id: true },
  })
  if (!vaccine) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({ error: 'Vaccine not found' })
    return
  }

  const created = await prisma.batch.create({
    data: { idVaccine: vaccineId, lotNumber, expirationDate },
    include,
  })

  res.status(constants.HTTP_STATUS_CREATED).json(formatBatch(created))
}

export async function updateBatch(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.batchId)
  if (id === null) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({ error: 'Invalid batch id' })
    return
  }

  const parsed = updateBatchSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const existing = await prisma.batch.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({ error: 'Batch not found' })
    return
  }

  const { vaccineId, lotNumber, expirationDate } = parsed.data
  const vaccine = await prisma.vaccine.findUnique({
    where: { id: vaccineId },
    select: { id: true },
  })
  if (!vaccine) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({ error: 'Vaccine not found' })
    return
  }

  const updated = await prisma.batch.update({
    where: { id },
    data: { idVaccine: vaccineId, lotNumber, expirationDate },
    include,
  })

  res.status(constants.HTTP_STATUS_OK).json(formatBatch(updated))
}

export async function deleteBatch(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.batchId)
  if (id === null) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({ error: 'Invalid batch id' })
    return
  }

  const existing = await prisma.batch.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({ error: 'Batch not found' })
    return
  }

  const [inventories, shipmentItems, immunizations] = await Promise.all([
    prisma.inventory.count({ where: { idBatch: id } }),
    prisma.shipmentItem.count({ where: { idBatch: id } }),
    prisma.immunization.count({ where: { idBatch: id } }),
  ])
  if (inventories + shipmentItems + immunizations > 0) {
    res.status(constants.HTTP_STATUS_CONFLICT).json({
      error: 'Batch is referenced by inventory, shipments or immunizations',
    })
    return
  }

  await prisma.batch.delete({ where: { id } })
  res.status(constants.HTTP_STATUS_OK).json({ message: 'Batch deleted' })
}
