import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { updateHealthCenterSchema } from '../schema'
import { firstZodError, parseId } from '@utils'
import { formatHC, include } from './helpers'

export async function updateHealthCenter(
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

  const parsed = updateHealthCenterSchema.safeParse(req.body)
  if (!parsed.success) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, firstZodError(parsed.error)),
      )
    return
  }

  const existing = await prisma.healthCenter.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Health center not found'))
    return
  }

  const { name, address, idParish } = parsed.data
  const parish = await prisma.parish.findUnique({
    where: { id: idParish },
    select: { id: true },
  })
  if (!parish) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(failed(constants.HTTP_STATUS_BAD_REQUEST, 'Parish not found'))
    return
  }

  const updated = await prisma.healthCenter.update({
    where: { id },
    data: { name, address, idParish },
    include,
  })

  res
    .status(constants.HTTP_STATUS_OK)
    .json(ok('Centro de salud actualizado correctamente', formatHC(updated)))
}
