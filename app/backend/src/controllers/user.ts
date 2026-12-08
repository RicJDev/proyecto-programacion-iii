import { Request, Response } from 'express'
import { constants } from 'node:http2'
import bcrypt from 'bcrypt'
import { prisma } from '../config/client'
import { createUserSchema, updateUserSchema } from '../schemas/user.schema'

function formatUser(user: {
  id: number
  name: string
  email: string
  roles: { name: string }[]
}) {
  return {
    id: String(user.id),
    name: user.name,
    email: user.email,
    role: user.roles[0]?.name ?? '',
  }
}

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

export async function createUser(req: Request, res: Response): Promise<void> {
  const parsed = createUserSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const { name, email, password, role } = parsed.data
  const normalizedEmail = email.trim().toLowerCase()

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  })
  if (existing) {
    res.status(constants.HTTP_STATUS_CONFLICT).json({
      error: 'Email already in use',
    })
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

  res.status(constants.HTTP_STATUS_CREATED).json(formatUser(created))
}

export async function getUsers(_req: Request, res: Response): Promise<void> {
  const users = await prisma.user.findMany({
    include: { roles: true },
    orderBy: { id: 'asc' },
  })

  res.status(constants.HTTP_STATUS_OK).json(users.map(formatUser))
}

export async function getUserById(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.userId)
  if (id === null) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Invalid user id',
    })
    return
  }

  const user = await prisma.user.findUnique({
    where: { id },
    include: { roles: true },
  })

  if (!user) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'User not found',
    })
    return
  }

  res.status(constants.HTTP_STATUS_OK).json(formatUser(user))
}

export async function updateUser(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.userId)
  if (id === null) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Invalid user id',
    })
    return
  }

  const parsed = updateUserSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const existing = await prisma.user.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'User not found',
    })
    return
  }

  const { name, email, role } = parsed.data
  const normalizedEmail = email.trim().toLowerCase()

  const emailOwner = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  })
  if (emailOwner && emailOwner.id !== id) {
    res.status(constants.HTTP_STATUS_CONFLICT).json({
      error: 'Email already in use',
    })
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

  res.status(constants.HTTP_STATUS_OK).json(formatUser(updated))
}

export async function deleteUser(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.userId)
  if (id === null) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'Invalid user id',
    })
    return
  }

  const existing = await prisma.user.findUnique({
    where: { id },
    select: { id: true },
  })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({
      error: 'User not found',
    })
    return
  }

  await prisma.user.delete({ where: { id } })

  res.status(constants.HTTP_STATUS_OK).json({
    message: 'User deleted',
  })
}
