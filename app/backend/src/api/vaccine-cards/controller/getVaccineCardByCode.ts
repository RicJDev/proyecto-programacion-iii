import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { cardInclude, formatCard } from './helpers'

export async function getVaccineCardByCode(
  req: Request,
  res: Response,
): Promise<void> {
  const raw = req.params.vaccineCardCode
  const code = Array.isArray(raw) ? raw[0] : (raw ?? '')
  const card = await prisma.vaccineCard.findUnique({
    where: { code },
    include: cardInclude,
  })
  if (!card) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Vaccine card not found'))
    return
  }
  res
    .status(constants.HTTP_STATUS_OK)
    .json(ok('Tarjeta de vacunación obtenida correctamente', formatCard(card)))
}
