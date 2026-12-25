import { ok, failed } from '@utils/response'
import { Request, Response } from 'express'
import { constants } from 'node:http2'
import bcrypt from 'bcrypt'
import { prisma } from '@config/client'
import { createUserSchema } from '../schema'
import { firstZodError } from '@utils'
import { formatUser } from './helpers'

export async function createUser(req: Request, res: Response): Promise<void> {
  const parsed = createUserSchema.safeParse(req.body)
  if (!parsed.success) {
    res
      .status(constants.HTTP_STATUS_BAD_REQUEST)
      .json(
        failed(constants.HTTP_STATUS_BAD_REQUEST, firstZodError(parsed.error)),
      )
    return
  }

  const { name, email, password, role } = parsed.data
  const normalizedEmail = email.trim().toLowerCase()

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  })
  if (existing) {
    res
      .status(constants.HTTP_STATUS_CONFLICT)
      .json(failed(constants.HTTP_STATUS_CONFLICT, 'Email already in use'))
    return
  }

  const passwordHash = await bcrypt.hash(password, 10)
  const created = await prisma.user.create({
    data: {
      name,
      email: normalizedEmail,
      passwordHash,
      roles: {
        connectOrCreate: {
          where: { name: role },
          create: { name: role },
        },
      },
    },
    include: { roles: true },
  })

  res
    .status(constants.HTTP_STATUS_CREATED)
    .json(ok('Usuario creado correctamente', formatUser(created)))
}
