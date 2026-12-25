import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { createMedicalExamSchema } from '../schema'
import { firstZodError } from '@utils'
import { formatExam, include } from './helpers'

export async function createMedicalExam(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = createMedicalExamSchema.safeParse(req.body)
  if (!parsed.success) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, firstZodError(parsed.error)),
      )
    return
  }

  const { name, description, parameters } = parsed.data
  const created = await prisma.medicalExam.create({
    data: {
      name,
      description: description ?? null,
      ...(parameters?.length ? { parameters: { create: parameters } } : {}),
    },
    include,
  })

  res
    .status(constants.HTTP_STATUS_CREATED)
    .json(ok('Examen médico creado correctamente', formatExam(created)))
}
