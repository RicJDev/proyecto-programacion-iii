import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { cardInclude, formatCardList } from './helpers'

export async function getVaccineCards(_req: Request, res: Response): Promise<void> {
  const cards = await prisma.vaccineCard.findMany({
    include: cardInclude,
    orderBy: { id: 'asc' },
  })
  res.status(constants.HTTP_STATUS_OK).json(cards.map(formatCardList))
}
