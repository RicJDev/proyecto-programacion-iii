import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { parseId } from '@utils'
import { formatResult, include } from './helpers'

export async function getMedicalExamResults(
  req: Request,
  res: Response,
): Promise<void> {
  const personId = parseId(
    typeof req.query.personId === 'string' ? req.query.personId : undefined,
  )

  const results = await prisma.medicalExamResult.findMany({
    where: {
      ...(personId ? { idPerson: personId } : {}),
    },
    include,
    orderBy: { date: 'desc' },
  })

  res.status(constants.HTTP_STATUS_OK).json(results.map(formatResult))
}
