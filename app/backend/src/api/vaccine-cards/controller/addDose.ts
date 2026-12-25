import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { addDoseSchema } from '../schema'
import { firstZodError } from '@utils'
import { decreaseStock, StockError } from '@services/inventory'
import {
  cardInclude,
  ImmunizationWithBatch,
  mapDose,
  parseNumericId,
} from './helpers'

export async function addDose(req: Request, res: Response): Promise<void> {
  const raw = req.params.vaccineCardCode
  const code = Array.isArray(raw) ? raw[0] : (raw ?? '')
  const parsed = addDoseSchema.safeParse(req.body)
  if (!parsed.success) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, firstZodError(parsed.error)),
      )
    return
  }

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

  const healthCenterId = parseNumericId(parsed.data.healthCenterId)
  if (!healthCenterId) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, 'healthCenterId inválido'),
      )
    return
  }

  const [center, vaccine] = await Promise.all([
    prisma.healthCenter.findUnique({
      where: { id: healthCenterId },
      select: { id: true },
    }),
    prisma.vaccine.findFirst({
      where: { name: { equals: parsed.data.vaccine } },
      select: { id: true, name: true },
    }),
  ])
  if (!center) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Health center not found'))
    return
  }
  if (!vaccine) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(failed(constants.HTTP_STATUS_BAD_REQUEST, 'Vaccine not found'))
    return
  }

  const batch = await prisma.batch.findFirst({
    where: { lotNumber: parsed.data.batch, idVaccine: vaccine.id },
    select: { id: true, lotNumber: true },
  })
  if (!batch) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Batch not found'))
    return
  }

  try {
    await prisma.$transaction(async (tx) => {
      await decreaseStock(tx, healthCenterId, batch.id, 1)
      await tx.immunization.create({
        data: {
          idVaccineCard: card.id,
          idBatch: batch.id,
          idHealthCenter: healthCenterId,
          dateTime: parsed.data.appliedAt,
        },
      })
    })
  } catch (err) {
    if (err instanceof StockError) {
      res.status(err.statusCode).json(failed(err.statusCode, err.message))
      return
    }
    throw err
  }

  const updated = await prisma.vaccineCard.findUniqueOrThrow({
    where: { code },
    include: cardInclude,
  })

  res.status(constants.HTTP_STATUS_CREATED).json(
    ok('Dosis registrada correctamente', {
      code: updated.code,
      doses: (updated.immunizations as unknown as ImmunizationWithBatch[]).map(
        (im, idx) => ({ ...mapDose(im), doseNumber: idx + 1 }),
      ),
    }),
  )
}
