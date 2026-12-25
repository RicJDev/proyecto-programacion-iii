import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { updatePersonSchema } from '../schema'
import { firstZodError, parseId } from '@utils'
import { formatPerson } from './helpers'

export async function updatePerson(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.personId)
  if (id === null) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(failed(constants.HTTP_STATUS_BAD_REQUEST, 'Invalid person id'))
    return
  }

  const parsed = updatePersonSchema.safeParse(req.body)
  if (!parsed.success) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, firstZodError(parsed.error)),
      )
    return
  }

  const existing = await prisma.person.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Person not found'))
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

  res
    .status(constants.HTTP_STATUS_OK)
    .json(ok('Persona actualizada correctamente', formatPerson(updated)))
}
