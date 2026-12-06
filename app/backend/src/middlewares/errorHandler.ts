import type { NextFunction, Request, Response } from 'express'
import { constants } from 'node:http2'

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

  res.status(statusCode).json({
    success: false,
    message: err.message || 'Error interno del servidor',
    ...(process.env.NODE_ENV !== 'production' ? { stack: err.stack } : {}),
  })
}
