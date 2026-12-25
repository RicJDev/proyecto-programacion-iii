import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '@config/client'
import { updateUserSchema } from '../schema'
import { firstZodError, parseId } from '@utils'
import { formatUser } from './helpers'

export async function updateUser(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.userId)
  if (id === null) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(failed(constants.HTTP_STATUS_BAD_REQUEST, 'Invalid user id'))
    return
  }

  const parsed = updateUserSchema.safeParse(req.body)
  if (!parsed.success) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, firstZodError(parsed.error)),
      )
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

  const { name, email, role } = parsed.data
  const normalizedEmail = email.trim().toLowerCase()

  const emailOwner = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  })
  if (emailOwner && emailOwner.id !== id) {
    res
      .status(constants.HTTP_STATUS_CONFLICT)
      .json(failed(constants.HTTP_STATUS_CONFLICT, 'Email already in use'))
    return
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      name,
      email: normalizedEmail,
      roles: {
        set: [],
        connectOrCreate: {
          where: { name: role },
          create: { name: role },
        },
      },
    },
    include: { roles: true },
  })

  res
    .status(constants.HTTP_STATUS_OK)
    .json(ok('Usuario actualizado correctamente', formatUser(updated)))
}
