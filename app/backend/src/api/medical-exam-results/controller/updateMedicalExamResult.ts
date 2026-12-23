import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { updateMedicalExamResultSchema } from '../schema'
import { firstZodError, parseId } from '@utils'
import { formatResult, include } from './helpers'

export async function updateMedicalExamResult(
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

  const parsed = updateMedicalExamResultSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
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

  if (parsed.data.parameterId) {
    const parameter = await prisma.medicalExamParameter.findUnique({
      where: { id: parsed.data.parameterId },
      select: { id: true },
    })
    if (!parameter) {
      res.status(constants.HTTP_STATUS_NOT_FOUND).json({
        error: 'Medical exam parameter not found',
      })
      return
    }
  }

  const updated = await prisma.medicalExamResult.update({
    where: { id },
    data: {
      ...(parsed.data.parameterId
        ? { idMedicalExamParameter: parsed.data.parameterId }
        : {}),
      ...(parsed.data.value !== undefined ? { value: parsed.data.value } : {}),
      ...(parsed.data.date ? { date: parsed.data.date } : {}),
    },
    include,
  })

  res.status(constants.HTTP_STATUS_OK).json(formatResult(updated))
}
