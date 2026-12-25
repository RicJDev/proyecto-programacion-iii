import type { NextFunction, Request, Response } from 'express'
import { constants } from 'node:http2'
import { failed } from '@utils/response'

export interface HttpError extends Error {
  status?: number
  statusCode?: number
}

export function errorHandler(
  err: HttpError,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  console.error('Error no controlado:', err)
  const statusCode =
    err.statusCode ?? err.status ?? constants.HTTP_STATUS_INTERNAL_SERVER_ERROR

  const message =
    statusCode === constants.HTTP_STATUS_INTERNAL_SERVER_ERROR
      ? 'Error interno en el servidor'
      : err.message
  res.status(statusCode).json(failed(statusCode, message))
}
