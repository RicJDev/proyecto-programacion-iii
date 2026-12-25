import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { updateMedicalExamSchema } from '../schema'
import { firstZodError, parseId } from '@utils'
import { formatExam, include } from './helpers'

export async function updateMedicalExam(
  req: Request,
  res: Response,
): Promise<void> {
  const id = parseId(req.params.examId)
  if (id === null) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(failed(constants.HTTP_STATUS_BAD_REQUEST, 'Invalid exam id'))
    return
  }

  const parsed = updateMedicalExamSchema.safeParse(req.body)
  if (!parsed.success) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, firstZodError(parsed.error)),
      )
    return
  }

  const existing = await prisma.medicalExam.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Medical exam not found'))
    return
  }

  const updated = await prisma.medicalExam.update({
    where: { id },
    data: {
      ...(parsed.data.name ? { name: parsed.data.name } : {}),
      ...(parsed.data.description !== undefined
        ? { description: parsed.data.description }
        : {}),
    },
    include,
  })

  res
    .status(constants.HTTP_STATUS_OK)
    .json(ok('Examen médico actualizado correctamente', formatExam(updated)))
}
