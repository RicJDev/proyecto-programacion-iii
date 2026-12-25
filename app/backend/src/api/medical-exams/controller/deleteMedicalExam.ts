import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { parseId } from '@utils'

export async function deleteMedicalExam(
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

  const results = await prisma.medicalExamResult.count({
    where: { medicalExamParameter: { idMedicalExam: id } },
  })
  if (results > 0) {
    res
      .status(constants.HTTP_STATUS_CONFLICT)
      .json(
        failed(
          constants.HTTP_STATUS_CONFLICT,
          'Medical exam has registered results',
        ),
      )
    return
  }

  await prisma.medicalExam.delete({ where: { id } })
  res
    .status(constants.HTTP_STATUS_OK)
    .json(ok('Examen médico eliminado correctamente', null))
}
