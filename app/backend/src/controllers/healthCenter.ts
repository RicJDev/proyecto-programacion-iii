import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '../config/client'
import {
  createHealthCenterSchema,
  updateHealthCenterSchema,
} from '../schemas/healthCenter.schema'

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

type HCWithParish = {
  id: number
  name: string
  address: string
  idParish: number
  parish: {
    name: string
    municipality: { name: string; state: { name: string } }
  }
}

function formatHC(hc: HCWithParish) {
  return {
    id: hc.id,
    name: hc.name,
    address: hc.address,
    idParish: hc.idParish,
    parish: hc.parish.name,
    municipality: hc.parish.municipality.name,
    state: hc.parish.municipality.state.name,
  }
}

const include = {
  parish: { include: { municipality: { include: { state: true } } } },
} as const

export async function createHealthCenter(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = createHealthCenterSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const { name, address, idParish } = parsed.data
  const parish = await prisma.parish.findUnique({
    where: { id: idParish },
    select: { id: true },
  })
  if (!parish) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Parish not found',
    })
    return
  }

  const created = await prisma.healthCenter.create({
    data: { name, address, idParish },
    include,
  })

  res.status(constants.HTTP_STATUS_CREATED).json(formatHC(created))
}

export async function getHealthCenters(
  _req: Request,
  res: Response,
): Promise<void> {
  const centers = await prisma.healthCenter.findMany({
    include,
    orderBy: { id: 'asc' },
  })
  res.status(constants.HTTP_STATUS_OK).json(centers.map(formatHC))
}

export async function getHealthCenterById(
  req: Request,
  res: Response,
): Promise<void> {
  const id = parseId(req.params.healthCenterId)
  if (id === null) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Invalid health center id',
    })
    return
  }

  const center = await prisma.healthCenter.findUnique({ where: { id }, include })
  if (!center) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Health center not found',
    })
    return
  }

  res.status(constants.HTTP_STATUS_OK).json(formatHC(center))
}

export async function updateHealthCenter(
  req: Request,
  res: Response,
): Promise<void> {
  const id = parseId(req.params.healthCenterId)
  if (id === null) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Invalid health center id',
    })
    return
  }

  const parsed = updateHealthCenterSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const existing = await prisma.healthCenter.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Health center not found',
    })
    return
  }

  const { name, address, idParish } = parsed.data
  const parish = await prisma.parish.findUnique({
    where: { id: idParish },
    select: { id: true },
  })
  if (!parish) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Parish not found',
    })
    return
  }

  const updated = await prisma.healthCenter.update({
    where: { id },
    data: { name, address, idParish },
    include,
  })

  res.status(constants.HTTP_STATUS_OK).json(formatHC(updated))
}

export async function deleteHealthCenter(
  req: Request,
  res: Response,
): Promise<void> {
  const id = parseId(req.params.healthCenterId)
  if (id === null) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Invalid health center id',
    })
    return
  }

  const existing = await prisma.healthCenter.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Health center not found',
    })
    return
  }

  await prisma.healthCenter.delete({ where: { id } })
  res.status(constants.HTTP_STATUS_OK).json({ message: 'Health center deleted' })
}
