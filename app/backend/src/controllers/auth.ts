import { Request, Response } from 'express'
import { constants } from 'node:http2'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import { prisma, JWT_SECRET, JWT_EXPIRES_IN } from '../config'
import { loginSchema, registerSchema } from '../schemas/auth.schema'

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

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const parsed = loginSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
        error: firstZodError(parsed.error),
      })
      return
    }

    const { email, password } = parsed.data
    const normalizedEmail = email.trim().toLowerCase()

    const dbUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { roles: true },
    })

    if (!dbUser) {
      res.status(constants.HTTP_STATUS_UNAUTHORIZED).json({
        error: 'Credenciales inválidas',
      })
      return
    }

    const passwordMatches = await bcrypt.compare(password, dbUser.passwordHash)
    if (!passwordMatches) {
      res.status(constants.HTTP_STATUS_UNAUTHORIZED).json({
        error: 'Credenciales inválidas',
      })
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

    res.status(constants.HTTP_STATUS_OK).json({
      token,
      user,
    })
  } catch (error) {
    console.error('Error in login controller:', error)
    res.status(constants.HTTP_STATUS_INTERNAL_SERVER_ERROR).json({
      error: 'Error interno del servidor al procesar el inicio de sesión',
    })
  }
}

export async function register(req: Request, res: Response): Promise<void> {
  try {
    const parsed = registerSchema.safeParse(req.body)
    if (!parsed.success) {
      res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
        error: firstZodError(parsed.error),
      })
      return
    }

    const { name, email, password, role } = parsed.data

    const requesterRoles = req.user?.roles ?? []
    if (!requesterRoles.includes('admin')) {
      res.status(constants.HTTP_STATUS_FORBIDDEN).json({
        error: 'Permisos insuficientes',
      })
      return
    }

    const normalizedEmail = email.trim().toLowerCase()

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    })

    if (existingUser) {
      res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
        error: 'El correo ya está registrado',
      })
      return
    }

    const dbRole = await prisma.role.findUnique({
      where: { name: role.trim() },
    })

    if (!dbRole) {
      res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
        error: 'Rol inválido',
      })
      return
    }

    const passwordHash = await bcrypt.hash(password, 10)

    const createdUser = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        roles: {
          connect: { id: dbRole.id },
        },
      },
      include: { roles: true },
    })

    res.status(constants.HTTP_STATUS_CREATED).json(formatUser(createdUser))
  } catch (error) {
    console.error('Error in register controller:', error)
    res.status(constants.HTTP_STATUS_INTERNAL_SERVER_ERROR).json({
      error: 'Error interno del servidor al registrar el usuario',
    })
  }
}

export async function logout(_req: Request, res: Response): Promise<void> {
  res.status(constants.HTTP_STATUS_OK).json({
    message: 'Sesión cerrada exitosamente',
  })
}
