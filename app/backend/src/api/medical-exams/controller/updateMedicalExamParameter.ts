import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { updateMedicalExamParameterSchema } from '../schema'
import { firstZodError, parseId } from '@utils'

export async function updateMedicalExamParameter(
  req: Request,
  res: Response,
): Promise<void> {
  const examId = parseId(req.params.examId)
  const parameterId = parseId(req.params.parameterId)
  if (examId === null || parameterId === null) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Invalid exam or parameter id',
    })
    return
  }

  const parsed = updateMedicalExamParameterSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const existing = await prisma.medicalExamParameter.findFirst({
    where: { id: parameterId, idMedicalExam: examId },
    select: { id: true },
  })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Medical exam parameter not found',
    })
    return
  }

  const updated = await prisma.medicalExamParameter.update({
    where: { id: parameterId },
    data: { min: parsed.data.min, max: parsed.data.max },
  })

  res.status(constants.HTTP_STATUS_OK).json({
    id: updated.id,
    min: Number(updated.min),
    max: Number(updated.max),
  })
}
