import { Request, Response } from 'express'
import { constants } from 'node:http2'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { prisma, JWT_SECRET, JWT_EXPIRES_IN } from '@config'
import { loginSchema } from '../schema'
import { firstZodError } from '@utils'
import { formatUser } from './helpers'
import { ok, failed, genericInternalServerError } from '@utils/response'

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) {
      res
        .status(constants.HTTP_STATUS_BAD_REQUEST)
        .json(
          failed(
            constants.HTTP_STATUS_BAD_REQUEST,
            firstZodError(parsed.error),
          ),
        )
      return
    }

    const { email, password } = parsed.data
    const normalizedEmail = email.trim().toLowerCase()

    const dbUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        roles: {
          include: { permissions: true },
        },
      },
    })

    if (!dbUser) {
      res
        .status(constants.HTTP_STATUS_UNAUTHORIZED)
        .json(
          failed(constants.HTTP_STATUS_UNAUTHORIZED, 'Credenciales inválidas'),
        )
      return
    }

    const passwordMatches = await bcrypt.compare(password, dbUser.passwordHash)
    if (!passwordMatches) {
      res
        .status(constants.HTTP_STATUS_UNAUTHORIZED)
        .json(
          failed(constants.HTTP_STATUS_UNAUTHORIZED, 'Credenciales inválidas'),
        )
      return
    }

    const user = formatUser(dbUser)
    const token = jwt.sign(
      {
        sub: dbUser.id,
        email: dbUser.email,
        roles: dbUser.roles.map((r) => r.name),
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] },
    )

    res
      .status(constants.HTTP_STATUS_OK)
      .json(ok('Inicio de sesión exitoso', { user, token }))
  } catch (error) {
    console.error('Error in login controller:', error)
    res
      .status(constants.HTTP_STATUS_INTERNAL_SERVER_ERROR)
      .json(genericInternalServerError)
  }
}
