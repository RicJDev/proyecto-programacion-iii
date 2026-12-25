import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { buildPaginationMeta, parsePagination } from '@utils'
import { formatExam, include } from './helpers'

export async function getMedicalExams(
  req: Request,
  res: Response,
): Promise<void> {
  const pagination = parsePagination(req.query)
  if (!pagination) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(
          constants.HTTP_STATUS_BAD_REQUEST,
          'Parámetros de paginación inválidos',
        ),
      )
    return
  }
  const { page, size } = pagination

  const [totalItems, exams] = await prisma.$transaction([
    prisma.medicalExam.count(),
    prisma.medicalExam.findMany({
      include,
      orderBy: { id: 'asc' },
      skip: (page - 1) * size,
      take: size,
    }),
  ])

  res
    .status(constants.HTTP_STATUS_OK)
    .json(
      ok(
        'Exámenes médicos obtenidos correctamente',
        exams.map(formatExam),
        buildPaginationMeta(page, size, totalItems),
      ),
    )
}
