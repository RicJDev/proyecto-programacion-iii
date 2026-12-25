import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { parseId } from '@utils'
import { formatHC, include } from './helpers'

export async function getHealthCenterById(
  req: Request,
  res: Response,
): Promise<void> {
  const id = parseId(req.params.healthCenterId)
  if (id === null) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, 'Invalid health center id'),
      )
    return
  }

  const center = await prisma.healthCenter.findUnique({
    where: { id },
    include,
  })
  if (!center) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Health center not found'))
    return
  }

  res
    .status(constants.HTTP_STATUS_OK)
    .json(ok('Centro de salud obtenido correctamente', formatHC(center)))
}
