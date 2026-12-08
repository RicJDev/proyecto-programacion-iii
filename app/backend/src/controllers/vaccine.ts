import type { Request, Response } from 'express'
import { prisma } from '../config'
import { constants } from 'node:http2'

export async function getVaccines(_req: Request, res: Response) {
  const vaccines = await prisma.vaccine.findMany({
    orderBy: {
      id: 'desc',
    },
  })

  res.status(constants.HTTP_STATUS_OK).json(vaccines)
}
