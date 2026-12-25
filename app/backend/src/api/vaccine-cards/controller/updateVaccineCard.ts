import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { updateVaccineCardSchema } from '../schema'
import { firstZodError } from '@utils'
import {
  cardInclude,
  ImmunizationWithBatch,
  mapDose,
  parseNumericId,
} from './helpers'

export async function updateVaccineCard(
  req: Request,
  res: Response,
): Promise<void> {
  const raw = req.params.vaccineCardCode
  const code = Array.isArray(raw) ? raw[0] : (raw ?? '')
  const parsed = updateVaccineCardSchema.safeParse(req.body)
  if (!parsed.success) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, firstZodError(parsed.error)),
      )
    return
  }

  const healthCenterId = parseNumericId(parsed.data.healthCenterId)
  if (!healthCenterId) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, 'healthCenterId inválido'),
      )
    return
  }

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

  const center = await prisma.healthCenter.findUnique({
    where: { id: healthCenterId },
    select: { id: true },
  })
  if (!center) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Health center not found'))
    return
  }

  const updated = await prisma.vaccineCard.update({
    where: { code },
    data: { status: parsed.data.status },
    include: cardInclude,
  })

  res.status(constants.HTTP_STATUS_OK).json(
    ok('Tarjeta de vacunación actualizada correctamente', {
      code: updated.code,
      personId: updated.idPerson,
      healthCenterId,
      status: updated.status,
      doses: (updated.immunizations as unknown as ImmunizationWithBatch[]).map(
        (im, idx) => ({ ...mapDose(im), doseNumber: idx + 1 }),
      ),
    }),
  )
}
