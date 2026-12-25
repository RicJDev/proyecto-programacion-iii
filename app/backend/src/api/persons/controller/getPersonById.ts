import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { parseId } from '@utils'
import { formatPerson } from './helpers'

export async function getPersonById(
  req: Request,
  res: Response,
): Promise<void> {
  const id = parseId(req.params.personId)
  if (id === null) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(failed(constants.HTTP_STATUS_BAD_REQUEST, 'Invalid person id'))
    return
  }

  const person = await prisma.person.findUnique({ where: { id } })
  if (!person) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'Person not found'))
    return
  }

  res
    .status(constants.HTTP_STATUS_OK)
    .json(ok('Persona obtenida correctamente', formatPerson(person)))
}
