import { failed } from '@utils/response'
import type { Request, Response } from 'express'
import { constants } from 'node:http2'

export function notFoundHandler(req: Request, res: Response): void {
  res
    .status(constants.HTTP_STATUS_NOT_FOUND)
    .json(
      failed(
        constants.HTTP_STATUS_NOT_FOUND,
        `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
      ),
    )
}
