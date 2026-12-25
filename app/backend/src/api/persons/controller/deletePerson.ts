import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { parseId } from '@utils'

export async function deletePerson(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.personId)
  if (id === null) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(failed(constants.HTTP_STATUS_BAD_REQUEST, 'Invalid person id'))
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

  await prisma.person.delete({ where: { id } })
  res
    .status(constants.HTTP_STATUS_OK)
    .json(ok('Persona eliminada correctamente', null))
}
