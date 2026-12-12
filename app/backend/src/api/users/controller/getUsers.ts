import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { formatUser } from './helpers'

export async function getUsers(_req: Request, res: Response): Promise<void> {
  const users = await prisma.user.findMany({
    include: { roles: true },
    orderBy: { id: 'asc' },
  })

  res.status(constants.HTTP_STATUS_OK).json(users.map(formatUser))
}
