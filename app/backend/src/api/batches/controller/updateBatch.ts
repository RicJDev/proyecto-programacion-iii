import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { updateBatchSchema } from '../schema'
import { firstZodError, parseId } from '@utils'
import { formatBatch, include } from './helpers'

export async function updateBatch(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.batchId)
  if (id === null) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(failed(constants.HTTP_STATUS_BAD_REQUEST, 'Invalid batch id'))
    return
  }

  const parsed = updateBatchSchema.safeParse(req.body)
  if (!parsed.success) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, firstZodError(parsed.error)),
      )
    return
  }

  const existing = await prisma.batch.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Batch not found'))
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

  const updated = await prisma.batch.update({
    where: { id },
    data: { idVaccine: vaccineId, lotNumber, expirationDate },
    include,
  })

  res
    .status(constants.HTTP_STATUS_OK)
    .json(ok('Lote actualizado correctamente', formatBatch(updated)))
}
