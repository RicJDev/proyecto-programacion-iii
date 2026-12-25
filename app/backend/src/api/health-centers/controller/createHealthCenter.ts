import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { createHealthCenterSchema } from '../schema'
import { firstZodError } from '@utils'
import { formatHC, include } from './helpers'

export async function createHealthCenter(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = createHealthCenterSchema.safeParse(req.body)
  if (!parsed.success) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, firstZodError(parsed.error)),
      )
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

  const created = await prisma.healthCenter.create({
    data: { name, address, idParish },
    include,
  })

  res
    .status(constants.HTTP_STATUS_CREATED)
    .json(ok('Centro de salud creado correctamente', formatHC(created)))
}
