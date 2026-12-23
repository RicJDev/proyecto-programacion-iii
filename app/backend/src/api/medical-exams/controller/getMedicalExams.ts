import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { formatExam, include } from './helpers'

export async function getMedicalExams(
  _req: Request,
  res: Response,
): Promise<void> {
  const exams = await prisma.medicalExam.findMany({
    include,
    orderBy: { id: 'asc' },
  })
  res.status(constants.HTTP_STATUS_OK).json(exams.map(formatExam))
}
