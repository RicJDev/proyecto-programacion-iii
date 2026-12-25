import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { createVaccineCardSchema } from '../schema'
import { firstZodError } from '@utils'
import {
  cardInclude,
  formatCard,
  getDefaultScheduleId,
  nextCardCode,
  parseNumericId,
} from './helpers'

export async function createVaccineCard(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = createVaccineCardSchema.safeParse(req.body)
  if (!parsed.success) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, firstZodError(parsed.error)),
      )
    return
  }

  const personId = parseNumericId(parsed.data.personId)
  const healthCenterId = parseNumericId(parsed.data.healthCenterId)
  if (!personId || !healthCenterId) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(
          constants.HTTP_STATUS_BAD_REQUEST,
          'personId o healthCenterId inválido',
        ),
      )
    return
  }

  const [person, center, scheduleId] = await Promise.all([
    prisma.person.findUnique({ where: { id: personId }, select: { id: true } }),
    prisma.healthCenter.findUnique({
      where: { id: healthCenterId },
      select: { id: true },
    }),
    getDefaultScheduleId(),
  ])
  if (!person) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Person not found'))
    return
  }
  if (!center) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Health center not found'))
    return
  }
  if (!scheduleId) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(
          constants.HTTP_STATUS_BAD_REQUEST,
          'No vaccination schedule configured',
        ),
      )
    return
  }

  const created = await prisma.vaccineCard.create({
    data: {
      code: await nextCardCode(),
      idPerson: personId,
      idVaccinationSchedule: scheduleId,
      status: 'active',
      emissionDate: parsed.data.issuedAt,
    },
    include: cardInclude,
  })

  res.status(constants.HTTP_STATUS_CREATED).json(
    ok('Tarjeta de vacunación creada correctamente', {
      ...formatCard(created),
      healthCenterId,
    }),
  )
}
