import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { parseId } from '@utils'
import { formatBatch, include } from './helpers'

export async function getBatchById(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.batchId)
  if (id === null) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(failed(constants.HTTP_STATUS_BAD_REQUEST, 'Invalid batch id'))
    return
  }

  const batch = await prisma.batch.findUnique({ where: { id }, include })
  if (!batch) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Batch not found'))
    return
  }

  res
    .status(constants.HTTP_STATUS_OK)
    .json(ok('Lote obtenido correctamente', formatBatch(batch)))
}
