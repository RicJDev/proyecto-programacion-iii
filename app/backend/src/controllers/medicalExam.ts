import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '../config/client'
import {
  createMedicalExamParameterSchema,
  createMedicalExamSchema,
  updateMedicalExamParameterSchema,
  updateMedicalExamSchema,
} from '../schemas/medicalExam.schema'

function firstZodError(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? 'Datos inválidos'
}

function parseId(raw: string | string[] | undefined) {
  const value = Array.isArray(raw) ? raw[0] : raw
  if (value === undefined) return null
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) return null
  return id
}

function formatExam(exam: any) {
  return {
    id: exam.id,
    name: exam.name,
    description: exam.description,
    parameters: (exam.parameters ?? []).map((parameter: any) => ({
      id: parameter.id,
      min: Number(parameter.min),
      max: Number(parameter.max),
    })),
  }
}

const include = {
  parameters: { orderBy: { id: 'asc' as const } },
} as const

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

export async function createMedicalExam(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = createMedicalExamSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const { name, description, parameters } = parsed.data
  const created = await prisma.medicalExam.create({
    data: {
      name,
      description: description ?? null,
      ...(parameters?.length
        ? { parameters: { create: parameters } }
        : {}),
    },
    include,
  })

  res.status(constants.HTTP_STATUS_CREATED).json(formatExam(created))
}

export async function updateMedicalExam(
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

  const parsed = updateMedicalExamSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const existing = await prisma.medicalExam.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Medical exam not found',
    })
    return
  }

  const updated = await prisma.medicalExam.update({
    where: { id },
    data: {
      ...(parsed.data.name ? { name: parsed.data.name } : {}),
      ...(parsed.data.description !== undefined
        ? { description: parsed.data.description }
        : {}),
    },
    include,
  })

  res.status(constants.HTTP_STATUS_OK).json(formatExam(updated))
}

export async function deleteMedicalExam(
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

  const existing = await prisma.medicalExam.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Medical exam not found',
    })
    return
  }

  const results = await prisma.medicalExamResult.count({
    where: { medicalExamParameter: { idMedicalExam: id } },
  })
  if (results > 0) {
    res.status(constants.HTTP_STATUS_CONFLICT).json({
      error: 'Medical exam has registered results',
    })
    return
  }

  await prisma.medicalExam.delete({ where: { id } })
  res.status(constants.HTTP_STATUS_OK).json({ message: 'Medical exam deleted' })
}

export async function createMedicalExamParameter(
  req: Request,
  res: Response,
): Promise<void> {
  const examId = parseId(req.params.examId)
  if (examId === null) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Invalid exam id',
    })
    return
  }

  const parsed = createMedicalExamParameterSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const exam = await prisma.medicalExam.findUnique({
    where: { id: examId },
    select: { id: true },
  })
  if (!exam) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Medical exam not found',
    })
    return
  }

  const created = await prisma.medicalExamParameter.create({
    data: {
      idMedicalExam: examId,
      min: parsed.data.min,
      max: parsed.data.max,
    },
  })

  res.status(constants.HTTP_STATUS_CREATED).json({
    id: created.id,
    min: Number(created.min),
    max: Number(created.max),
  })
}

export async function updateMedicalExamParameter(
  req: Request,
  res: Response,
): Promise<void> {
  const examId = parseId(req.params.examId)
  const parameterId = parseId(req.params.parameterId)
  if (examId === null || parameterId === null) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Invalid exam or parameter id',
    })
    return
  }

  const parsed = updateMedicalExamParameterSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const existing = await prisma.medicalExamParameter.findFirst({
    where: { id: parameterId, idMedicalExam: examId },
    select: { id: true },
  })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Medical exam parameter not found',
    })
    return
  }

  const updated = await prisma.medicalExamParameter.update({
    where: { id: parameterId },
    data: { min: parsed.data.min, max: parsed.data.max },
  })

  res.status(constants.HTTP_STATUS_OK).json({
    id: updated.id,
    min: Number(updated.min),
    max: Number(updated.max),
  })
}

export async function deleteMedicalExamParameter(
  req: Request,
  res: Response,
): Promise<void> {
  const examId = parseId(req.params.examId)
  const parameterId = parseId(req.params.parameterId)
  if (examId === null || parameterId === null) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Invalid exam or parameter id',
    })
    return
  }

  const existing = await prisma.medicalExamParameter.findFirst({
    where: { id: parameterId, idMedicalExam: examId },
    select: { id: true },
  })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Medical exam parameter not found',
    })
    return
  }

  const results = await prisma.medicalExamResult.count({
    where: { idMedicalExamParameter: parameterId },
  })
  if (results > 0) {
    res.status(constants.HTTP_STATUS_CONFLICT).json({
      error: 'Medical exam parameter has registered results',
    })
    return
  }

  await prisma.medicalExamParameter.delete({ where: { id: parameterId } })
  res.status(constants.HTTP_STATUS_OK).json({
    message: 'Medical exam parameter deleted',
  })
}
