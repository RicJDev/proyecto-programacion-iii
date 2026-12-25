import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'

export async function deleteVaccineCard(
  req: Request,
  res: Response,
): Promise<void> {
  const raw = req.params.vaccineCardCode
  const code = Array.isArray(raw) ? raw[0] : (raw ?? '')
  const existing = await prisma.vaccineCard.findUnique({
    where: { code },
    select: { id: true },
  })
  if (!existing) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Vaccine card not found'))
    return
  }
  await prisma.vaccineCard.delete({ where: { code } })
  res
    .status(constants.HTTP_STATUS_OK)
    .json(ok('Tarjeta de vacunación eliminada correctamente', null))
}
