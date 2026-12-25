import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { parseId } from '@utils'

export async function deleteUser(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.userId)
  if (id === null) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(failed(constants.HTTP_STATUS_BAD_REQUEST, 'Invalid user id'))
    return
  }

  const existing = await prisma.user.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    res
      .status(constants.HTTP_STATUS_NOT_FOUND)
      .json(failed(constants.HTTP_STATUS_NOT_FOUND, 'User not found'))
    return
  }

  await prisma.user.delete({ where: { id } })

  res
    .status(constants.HTTP_STATUS_OK)
    .json(ok('Usuario eliminado correctamente', null))
}
