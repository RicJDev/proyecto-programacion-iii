import { prisma } from '@config'
import type { Request, Response } from 'express'
import { constants } from 'node:http2'
import { ok, failed } from '@utils/response'

export async function checkHealth(req: Request, res: Response) {
  try {
    await prisma.$queryRaw`SELECT 1`
    res.status(constants.HTTP_STATUS_OK).json(
      ok('Servicio disponible', {
        status: 'ok',
        service: 'SINACIMN API',
        database: 'ok',
        timestamp: new Date().toISOString(),
      }),
    )
  } catch (error) {
    console.error(`error en ${req.path}:`, error)
    res
      .status(constants.HTTP_STATUS_SERVICE_UNAVAILABLE)
      .json(
        failed(
          constants.HTTP_STATUS_SERVICE_UNAVAILABLE,
          'Servicio no disponible',
        ),
      )
  }
}
