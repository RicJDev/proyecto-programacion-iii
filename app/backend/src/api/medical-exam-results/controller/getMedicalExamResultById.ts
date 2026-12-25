import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { parseId } from '@utils'
import { formatResult, include } from './helpers'

export async function getMedicalExamResultById(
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

  const result = await prisma.medicalExamResult.findUnique({
    where: { id },
    include,
  })
  if (!result) {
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

  res
    .status(constants.HTTP_STATUS_OK)
    .json(
      ok(
        'Resultado de examen médico obtenido correctamente',
        formatResult(result),
      ),
    )
}
