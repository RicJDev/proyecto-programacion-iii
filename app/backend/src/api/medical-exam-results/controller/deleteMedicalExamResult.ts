import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { parseId } from '@utils'

export async function deleteMedicalExamResult(
  req: Request,
  res: Response,
): Promise<void> {
  const id = parseId(req.params.resultId)
  if (id === null) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(failed(constants.HTTP_STATUS_BAD_REQUEST, 'Invalid result id'))
    return
  }

  const existing = await prisma.medicalExamResult.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(
        failed(
          constants.HTTP_STATUS_NOT_FOUND,
          'Medical exam result not found',
        ),
      )
    return
  }

  await prisma.medicalExamResult.delete({ where: { id } })
  res
    .status(constants.HTTP_STATUS_OK)
    .json(ok('Resultado de examen médico eliminado correctamente', null))
}
