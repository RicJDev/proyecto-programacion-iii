import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { parseId } from '@utils'
import { formatBatch, include } from './helpers'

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
