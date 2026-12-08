import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '../config/client'
import {
  createMedicalExamResultSchema,
  updateMedicalExamResultSchema,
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

function formatResult(result: any) {
  const min = Number(result.medicalExamParameter.min)
  const max = Number(result.medicalExamParameter.max)
  const value = Number(result.value)
  return {
    id: result.id,
    personId: result.idPerson,
    person: result.person
      ? {
          id: result.person.id,
          firstName: result.person.firstName,
          lastName: result.person.lastName,
          identificationNumber: result.person.identificationNumber,
        }
      : undefined,
    parameterId: result.idMedicalExamParameter,
    parameter: {
      id: result.medicalExamParameter.id,
      min,
      max,
      exam: {
        id: result.medicalExamParameter.medicalExam.id,
        name: result.medicalExamParameter.medicalExam.name,
      },
    },
    value,
    date: result.date.toISOString(),
    outOfRange: value < min || value > max,
  }
}

const include = {
  person: true,
  medicalExamParameter: { include: { medicalExam: true } },
} as const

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

export async function getMedicalExamResultById(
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

  const result = await prisma.medicalExamResult.findUnique({
    where: { id },
    include,
  })
  if (!result) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Medical exam result not found',
    })
    return
  }

  res.status(constants.HTTP_STATUS_OK).json(formatResult(result))
}

export async function createMedicalExamResult(
  req: Request,
  res: Response,
): Promise<void> {
  const parsed = createMedicalExamResultSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const { personId, parameterId, value, date } = parsed.data
  const [person, parameter] = await Promise.all([
    prisma.person.findUnique({ where: { id: personId }, select: { id: true } }),
    prisma.medicalExamParameter.findUnique({
      where: { id: parameterId },
      select: { id: true },
    }),
  ])
  if (!person) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({ error: 'Person not found' })
    return
  }
  if (!parameter) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Medical exam parameter not found',
    })
    return
  }

  const created = await prisma.medicalExamResult.create({
    data: {
      idPerson: personId,
      idMedicalExamParameter: parameterId,
      value,
      date: date ?? new Date(),
    },
    include,
  })

  res.status(constants.HTTP_STATUS_CREATED).json(formatResult(created))
}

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
