import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { createMedicalExamResultSchema } from '../schema'
import { firstZodError } from '@utils'
import { formatResult, include } from './helpers'

export async function createMedicalExamResult(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = createMedicalExamResultSchema.safeParse(req.body)
  if (!parsed.success) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, firstZodError(parsed.error)),
      )
    return
  }

  const { personId, parameterId, value, date } = parsed.data
  const [person, parameter] = await Promise.all([
    prisma.person.findUnique({ where: { id: personId }, select: { id: true } }),
    prisma.medicalExamParameter.findUnique({
      where: { id: parameterId },
      select: { id: true },
    }),
  ])
  if (!person) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Person not found'))
    return
  }
  if (!parameter) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(
        failed(
          constants.HTTP_STATUS_NOT_FOUND,
          'Medical exam parameter not found',
        ),
      )
    return
  }

  const created = await prisma.medicalExamResult.create({
    data: {
      idPerson: personId,
      idMedicalExamParameter: parameterId,
      value,
      date: date ?? new Date(),
    },
    include,
  })

  res
    .status(constants.HTTP_STATUS_CREATED)
    .json(
      ok(
        'Resultado de examen médico creado correctamente',
        formatResult(created),
      ),
    )
}
