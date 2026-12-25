import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { parseId } from '@utils'

export async function deleteMedicalExamParameter(
  req: Request,
  res: Response,
): Promise<void> {
  const examId = parseId(req.params.examId)
  const parameterId = parseId(req.params.parameterId)
  if (examId === null || parameterId === null) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(
          constants.HTTP_STATUS_BAD_REQUEST,
          'Invalid exam or parameter id',
        ),
      )
    return
  }

  const existing = await prisma.medicalExamParameter.findFirst({
    where: { id: parameterId, idMedicalExam: examId },
    select: { id: true },
  })
  if (!existing) {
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

  const results = await prisma.medicalExamResult.count({
    where: { idMedicalExamParameter: parameterId },
  })
  if (results > 0) {
    res
      .status(constants.HTTP_STATUS_CONFLICT)
      .json(
        failed(
          constants.HTTP_STATUS_CONFLICT,
          'Medical exam parameter has registered results',
        ),
      )
    return
  }

  await prisma.medicalExamParameter.delete({ where: { id: parameterId } })
  res
    .status(constants.HTTP_STATUS_OK)
    .json(ok('Parámetro de examen médico eliminado correctamente', null))
}
