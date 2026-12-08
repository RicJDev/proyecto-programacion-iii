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
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) return null
  return id
}

function formatPerson(person: {
  id: number
  firstName: string
  secondName: string | null
  lastName: string
  secondLastName: string | null
  identificationNumber: string | null
  birthday: Date
  genre: string
  weight: unknown
}) {
  return {
    id: person.id,
    firstName: person.firstName,
    secondName: person.secondName,
    lastName: person.lastName,
    secondLastName: person.secondLastName,
    identificationNumber: person.identificationNumber,
    birthday: person.birthday,
    genre: person.genre,
    weight: Number(person.weight),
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

  const {
    firstName,
    secondName,
    lastName,
    secondLastName,
    identificationNumber,
    birthday,
    genre,
    weight,
  } = parsed.data

  if (identificationNumber) {
    const existing = await prisma.person.findUnique({
      where: { identificationNumber },
      select: { id: true },
    })
    if (existing) {
      res.status(constants.HTTP_STATUS_CONFLICT).json({
        error: 'Identification number already in use',
      })
      return
    }
  }

  const created = await prisma.person.create({
    data: {
      firstName,
      secondName: secondName ?? null,
      lastName,
      secondLastName: secondLastName ?? null,
      identificationNumber: identificationNumber ?? null,
      birthday,
      genre: genre.slice(0, 1).toUpperCase(),
      weight: weight ?? 0,
    },
  })

  res.status(constants.HTTP_STATUS_CREATED).json(formatPerson(created))
}

export async function getPersons(_req: Request, res: Response): Promise<void> {
  const persons = await prisma.person.findMany({ orderBy: { id: 'asc' } })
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

  res.status(constants.HTTP_STATUS_OK).json(formatPerson(person))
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

  const {
    firstName,
    secondName,
    lastName,
    secondLastName,
    identificationNumber,
    birthday,
    genre,
    weight,
  } = parsed.data

  if (identificationNumber) {
    const owner = await prisma.person.findUnique({
      where: { identificationNumber },
      select: { id: true },
    })
    if (owner && owner.id !== id) {
      res.status(constants.HTTP_STATUS_CONFLICT).json({
        error: 'Identification number already in use',
      })
      return
    }
  }

  const updated = await prisma.person.update({
    where: { id },
    data: {
      firstName,
      secondName: secondName ?? null,
      lastName,
      secondLastName: secondLastName ?? null,
      identificationNumber: identificationNumber ?? null,
      birthday,
      genre: genre.slice(0, 1).toUpperCase(),
      weight: weight ?? 0,
    },
  })

  res.status(constants.HTTP_STATUS_OK).json(formatPerson(updated))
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
