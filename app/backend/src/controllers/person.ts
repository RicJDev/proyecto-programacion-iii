import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '../config/client'
import { createPersonSchema, updatePersonSchema } from '../schemas/person.schema'

function firstZodError(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? 'Datos inválidos'
}

function parseId(raw: string | string[] | undefined) {
  const value = Array.isArray(raw) ? raw[0] : raw
  if (value === undefined) return null
  const normalized = value.startsWith('per_') ? value.slice(4) : value
  const id = Number(normalized)
  if (!Number.isInteger(id) || id <= 0) return null
  return id
}

function formatDate(date: Date) {
  return date.toISOString().slice(0, 10)
}

function formatPerson(person: {
  id: number
  firstName: string
  lastName: string
  identificationNumber: string | null
  birthday: Date
  genre: string
}) {
  return {
    id: `per_${String(person.id).padStart(3, '0')}`,
    firstName: person.firstName,
    lastName: person.lastName,
    documentId: person.identificationNumber ?? '',
    birthDate: formatDate(person.birthday),
    gender: person.genre,
  }
}

function formatPersonDetail(person: {
  id: number
  firstName: string
  lastName: string
  identificationNumber: string | null
  birthday: Date
  genre: string
}) {
  return {
    ...formatPerson(person),
    address: '',
  }
}

export async function createPerson(req: Request, res: Response): Promise<void> {
  const parsed = createPersonSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const { firstName, lastName, documentId, birthDate, gender } = parsed.data
  const existing = await prisma.person.findUnique({
    where: { identificationNumber: documentId },
    select: { id: true },
  })
  if (existing) {
    res.status(constants.HTTP_STATUS_CONFLICT).json({
      error: 'Document ID already in use',
    })
    return
  }

  const created = await prisma.person.create({
    data: {
      firstName,
      lastName,
      identificationNumber: documentId,
      birthday: birthDate,
      genre: gender.slice(0, 1).toUpperCase(),
      weight: 0,
    },
  })

  res.status(constants.HTTP_STATUS_CREATED).json({
    ...formatPerson(created),
    address: parsed.data.address ?? '',
  })
}

export async function getPersons(_req: Request, res: Response): Promise<void> {
  const persons = await prisma.person.findMany({
    orderBy: { id: 'asc' },
  })
  res.status(constants.HTTP_STATUS_OK).json(persons.map(formatPerson))
}

export async function getPersonById(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.personId)
  if (id === null) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Invalid person id',
    })
    return
  }

  const person = await prisma.person.findUnique({ where: { id } })
  if (!person) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Person not found',
    })
    return
  }

  res.status(constants.HTTP_STATUS_OK).json(formatPersonDetail(person))
}

export async function updatePerson(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.personId)
  if (id === null) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Invalid person id',
    })
    return
  }

  const parsed = updatePersonSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const existing = await prisma.person.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Person not found',
    })
    return
  }

  const { firstName, lastName, documentId, birthDate, gender, address } = parsed.data
  const docOwner = await prisma.person.findUnique({
    where: { identificationNumber: documentId },
    select: { id: true },
  })
  if (docOwner && docOwner.id !== id) {
    res.status(constants.HTTP_STATUS_CONFLICT).json({
      error: 'Document ID already in use',
    })
    return
  }

  const updated = await prisma.person.update({
    where: { id },
    data: {
      firstName,
      lastName,
      identificationNumber: documentId,
      birthday: birthDate,
      genre: gender.slice(0, 1).toUpperCase(),
    },
  })

  res.status(constants.HTTP_STATUS_OK).json({
    ...formatPerson(updated),
    address: address ?? '',
  })
}

export async function deletePerson(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.personId)
  if (id === null) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Invalid person id',
    })
    return
  }

  const existing = await prisma.person.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'Person not found',
    })
    return
  }

  await prisma.person.delete({ where: { id } })
  res.status(constants.HTTP_STATUS_OK).json({ message: 'Person deleted' })
}
