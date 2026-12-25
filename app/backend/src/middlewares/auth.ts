import type { NextFunction, Request, Response } from 'express'
import { constants } from 'node:http2'
import jwt from 'jsonwebtoken'
import { JWT_SECRET } from '@config'
import { failed } from '@utils/response'

export interface AuthPayload {
  sub: number
  email: string
  roles: string[]
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthPayload
    }
  }
}

export function authenticate(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const header = req.headers.authorization

  if (!header?.startsWith('Bearer ')) {
    res
      .status(constants.HTTP_STATUS_UNAUTHORIZED)
      .json(
        failed(
          constants.HTTP_STATUS_UNAUTHORIZED,
          'Token de autenticación requerido',
        ),
      )
    return
  }

  const token = header.slice('Bearer '.length).trim()

  try {
    const payload = jwt.verify(token, JWT_SECRET) as unknown as AuthPayload
    req.user = payload
    next()
  } catch {
    res
      .status(constants.HTTP_STATUS_UNAUTHORIZED)
      .json(
        failed(constants.HTTP_STATUS_UNAUTHORIZED, 'Token inválido o expirado'),
      )
  }
}
