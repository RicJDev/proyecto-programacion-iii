import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { createMedicalExamParameterSchema } from '../schema'
import { firstZodError, parseId } from '@utils'

export async function createMedicalExamParameter(
  req: Request,
  res: Response,
): Promise<void> {
  const examId = parseId(req.params.examId)
  if (examId === null) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(failed(constants.HTTP_STATUS_BAD_REQUEST, 'Invalid exam id'))
    return
  }

  const parsed = createMedicalExamParameterSchema.safeParse(req.body)
  if (!parsed.success) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, firstZodError(parsed.error)),
      )
    return
  }

  const exam = await prisma.medicalExam.findUnique({
    where: { id: examId },
    select: { id: true },
  })
  if (!exam) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Medical exam not found'))
    return
  }

  const created = await prisma.medicalExamParameter.create({
    data: {
      idMedicalExam: examId,
      min: parsed.data.min,
      max: parsed.data.max,
    },
  })

  res.status(constants.HTTP_STATUS_CREATED).json(
    ok('Parámetro de examen médico creado correctamente', {
      id: created.id,
      min: Number(created.min),
      max: Number(created.max),
    }),
  )
}
