import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { createPersonSchema } from '../schema'
import { firstZodError } from '@utils'
import { formatPerson } from './helpers'

export async function createPerson(req: Request, res: Response): Promise<void> {
  const parsed = createPersonSchema.safeParse(req.body)
  if (!parsed.success) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, firstZodError(parsed.error)),
      )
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
      res
        .status(constants.HTTP_STATUS_CONFLICT)
        .json(
          failed(
            constants.HTTP_STATUS_CONFLICT,
            'Identification number already in use',
          ),
        )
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

  res
    .status(constants.HTTP_STATUS_CREATED)
    .json(ok('Persona creada correctamente', formatPerson(created)))
}
