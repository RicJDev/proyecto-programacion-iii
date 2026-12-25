import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { getDate, getStr } from './helpers'

export async function getCoverage(req: Request, res: Response): Promise<void> {
  const vaccine = getStr(req.query.vaccine).trim()
  if (!vaccine) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(failed(constants.HTTP_STATUS_BAD_REQUEST, 'vaccine is required'))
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
        ? { idHealthCenter: Number(healthCenterIdRaw) || -1 }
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
        include: {
          parish: { include: { municipality: { include: { state: true } } } },
        },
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

  res.status(constants.HTTP_STATUS_OK).json(
    ok('Cobertura de vacunación obtenida correctamente', {
      vaccine,
      groupBy,
      data,
    }),
  )
}
