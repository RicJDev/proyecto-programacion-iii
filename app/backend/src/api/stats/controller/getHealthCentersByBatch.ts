import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { getDate, getStr } from './helpers'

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
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Batch not found'))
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
                ...(state
                  ? { municipality: { state: { name: { equals: state } } } }
                  : {}),
              },
            },
          }
        : {}),
    },
    include: {
      healthCenter: {
        include: {
          parish: { include: { municipality: { include: { state: true } } } },
        },
      },
    },
  })

  const byCenter = new Map<
    number,
    {
      id: number
      name: string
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
        id: hc.id,
        name: hc.name,
        state: hc.parish.municipality.state.name,
        parish: hc.parish.name,
        dosesApplied: 1,
      })
    }
  }

  res.status(constants.HTTP_STATUS_OK).json(
    ok('Centros de salud por lote obtenidos correctamente', {
      batchCode: batch.lotNumber,
      healthCenters: Array.from(byCenter.values()),
    }),
  )
}
