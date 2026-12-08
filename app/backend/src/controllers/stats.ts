import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '../config/client'

function getStr(q: unknown) {
  if (Array.isArray(q)) return String(q[0] ?? '')
  if (q === undefined || q === null) return ''
  return String(q)
}

function getDate(q: unknown) {
  const s = getStr(q)
  if (!s) return null
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? null : d
}

export async function getCoverage(req: Request, res: Response): Promise<void> {
  const vaccine = getStr(req.query.vaccine).trim()
  if (!vaccine) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'vaccine is required',
    })
    return
  }

  const groupBy = getStr(req.query.groupBy) || 'parish'
  const state = getStr(req.query.state).trim()
  const municipality = getStr(req.query.municipality).trim()
  const parish = getStr(req.query.parish).trim()
  const healthCenterIdRaw = getStr(req.query.healthCenterId).trim()
  const from = getDate(req.query.from)
  const to = getDate(req.query.to)

  const dateFilter: { gte?: Date; lte?: Date } = {}
  if (from) dateFilter.gte = from
  if (to) dateFilter.lte = to

  const immunizations = await prisma.immunization.findMany({
    where: {
      batch: { vaccine: { name: { equals: vaccine } } },
      ...(Object.keys(dateFilter).length ? { dateTime: dateFilter } : {}),
      ...(healthCenterIdRaw
        ? { idHealthCenter: Number(healthCenterIdRaw.replace(/^hc_/, '')) || -1 }
        : {}),
      ...(state || municipality || parish
        ? {
            healthCenter: {
              parish: {
                ...(parish ? { name: { equals: parish } } : {}),
                municipality: {
                  ...(municipality ? { name: { equals: municipality } } : {}),
                  ...(state ? { state: { name: { equals: state } } } : {}),
                },
              },
            },
          }
        : {}),
    },
    include: {
      healthCenter: {
        include: { parish: { include: { municipality: { include: { state: true } } } } },
      },
    },
  })

  const groups = new Map<string, number>()
  for (const im of immunizations) {
    let key = ''
    switch (groupBy) {
      case 'healthCenter':
        key = im.healthCenter.name
        break
      case 'municipality':
        key = im.healthCenter.parish.municipality.name
        break
      case 'state':
        key = im.healthCenter.parish.municipality.state.name
        break
      case 'parish':
      default:
        key = im.healthCenter.parish.name
        break
    }
    groups.set(key, (groups.get(key) ?? 0) + 1)
  }

  const data = Array.from(groups.entries()).map(([group, dosesApplied]) => ({
    group,
    dosesApplied,
    population: 0,
    coverage: 0,
  }))

  res.status(constants.HTTP_STATUS_OK).json({
    vaccine,
    groupBy,
    data,
  })
}

export async function getHealthCentersByBatch(
  req: Request,
  res: Response,
): Promise<void> {
  const raw = req.params.batchCode
  const batchCode = Array.isArray(raw) ? raw[0] : (raw ?? '')
  const from = getDate(req.query.from)
  const to = getDate(req.query.to)
  const state = getStr(req.query.state).trim()
  const parish = getStr(req.query.parish).trim()

  const batch = await prisma.batch.findFirst({
    where: { lotNumber: batchCode },
    select: { id: true, lotNumber: true },
  })
  if (!batch) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Batch not found',
    })
    return
  }

  const dateFilter: { gte?: Date; lte?: Date } = {}
  if (from) dateFilter.gte = from
  if (to) dateFilter.lte = to

  const immunizations = await prisma.immunization.findMany({
    where: {
      idBatch: batch.id,
      ...(Object.keys(dateFilter).length ? { dateTime: dateFilter } : {}),
      ...(state || parish
        ? {
            healthCenter: {
              parish: {
                ...(parish ? { name: { equals: parish } } : {}),
                ...(state ? { municipality: { state: { name: { equals: state } } } } : {}),
              },
            },
          }
        : {}),
    },
    include: {
      healthCenter: {
        include: { parish: { include: { municipality: { include: { state: true } } } } },
      },
    },
  })

  const byCenter = new Map<
    number,
    {
      id: string
      name: string
      code: string
      state: string
      parish: string
      dosesApplied: number
    }
  >()

  for (const im of immunizations) {
    const hc = im.healthCenter
    const current = byCenter.get(hc.id)
    if (current) {
      current.dosesApplied += 1
    } else {
      byCenter.set(hc.id, {
        id: `hc_${String(hc.id).padStart(3, '0')}`,
        name: hc.name,
        code: `CS-${String(hc.id).padStart(4, '0')}`,
        state: hc.parish.municipality.state.name,
        parish: hc.parish.name,
        dosesApplied: 1,
      })
    }
  }

  res.status(constants.HTTP_STATUS_OK).json({
    batchCode: batch.lotNumber,
    healthCenters: Array.from(byCenter.values()),
  })
}
