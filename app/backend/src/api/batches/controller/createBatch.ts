import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { createBatchSchema } from '../schema'
import { firstZodError } from '@utils'
import { formatBatch, include } from './helpers'

export async function createBatch(req: Request, res: Response): Promise<void> {
  const parsed = createBatchSchema.safeParse(req.body)
  if (!parsed.success) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, firstZodError(parsed.error)),
      )
    return
  }

  const { vaccineId, lotNumber, expirationDate } = parsed.data
  const vaccine = await prisma.vaccine.findUnique({
    where: { id: vaccineId },
    select: { id: true },
  })
  if (!vaccine) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Vaccine not found'))
    return
  }

  const created = await prisma.batch.create({
    data: { idVaccine: vaccineId, lotNumber, expirationDate },
    include,
  })

  res
    .status(constants.HTTP_STATUS_CREATED)
    .json(ok('Lote creado correctamente', formatBatch(created)))
}
