import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { formatPerson } from './helpers'

export async function getPersons(_req: Request, res: Response): Promise<void> {
  const persons = await prisma.person.findMany({ orderBy: { id: 'asc' } })
  res.status(constants.HTTP_STATUS_OK).json(persons.map(formatPerson))
}
