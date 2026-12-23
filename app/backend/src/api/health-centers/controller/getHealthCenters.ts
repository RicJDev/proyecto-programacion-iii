import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { formatHC, include } from './helpers'

export async function getHealthCenters(
  _req: Request,
  res: Response,
): Promise<void> {
  const centers = await prisma.healthCenter.findMany({
    include,
    orderBy: { id: 'asc' },
  })
  res.status(constants.HTTP_STATUS_OK).json(centers.map(formatHC))
}
