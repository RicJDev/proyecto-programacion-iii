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
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Invalid result id',
    })
    return
  }

  const existing = await prisma.medicalExamResult.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Medical exam result not found',
    })
    return
  }

  await prisma.medicalExamResult.delete({ where: { id } })
  res.status(constants.HTTP_STATUS_OK).json({
    message: 'Medical exam result deleted',
  })
}
