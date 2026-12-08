import { prisma } from '../config'
import type { Request, Response } from 'express'
import { constants } from 'node:http2'

export async function checkHealth(_req: Request, res: Response) {
  try {
    await prisma.$queryRaw`SELECT 1`
    res.status(constants.HTTP_STATUS_OK).json({
      success: true,
      status: 'ok',
      service: 'SINACIMN API',
      database: 'ok',
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error en /api/health:', error)
    res.status(constants.HTTP_STATUS_SERVICE_UNAVAILABLE).json({
      success: false,
      status: 'error',
      service: 'SINACIMN API',
      database: 'not response',
      timestamp: new Date().toISOString(),
    })
  }
}
