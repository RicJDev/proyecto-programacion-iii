import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { buildPaginationMeta, parseId, parsePagination } from '@utils'
import { formatResult, include } from './helpers'

export async function getMedicalExamResults(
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

  const personId = parseId(
    typeof req.query.personId === 'string' ? req.query.personId : undefined,
  )
  const where = {
    ...(personId ? { idPerson: personId } : {}),
  }

  const [totalItems, results] = await prisma.$transaction([
    prisma.medicalExamResult.count({ where }),
    prisma.medicalExamResult.findMany({
      where,
      include,
      orderBy: { date: 'desc' },
      skip: (page - 1) * size,
      take: size,
    }),
  ])

  res
    .status(constants.HTTP_STATUS_OK)
    .json(
      ok(
        'Resultados de exámenes médicos obtenidos correctamente',
        results.map(formatResult),
        buildPaginationMeta(page, size, totalItems),
      ),
    )
}
