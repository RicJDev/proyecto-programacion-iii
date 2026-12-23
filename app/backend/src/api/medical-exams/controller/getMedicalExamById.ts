import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { parseId } from '@utils'
import { formatExam, include } from './helpers'

export async function getMedicalExamById(
  req: Request,
  res: Response,
): Promise<void> {
  const id = parseId(req.params.examId)
  if (id === null) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Invalid exam id',
    })
    return
  }

  const exam = await prisma.medicalExam.findUnique({ where: { id }, include })
  if (!exam) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Medical exam not found',
    })
    return
  }

  res.status(constants.HTTP_STATUS_OK).json(formatExam(exam))
}
