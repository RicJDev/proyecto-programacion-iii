import { Router, type Request, type Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '../config/client'

const router = Router()

router.use('/', async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    res.status(constants.HTTP_STATUS_OK).json({
      success: true,
      status: 'ok',
      service: 'SINACIMN API',
      database: 'MariaDB operativo',
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error('Error en /api/health:', error)
    res.status(constants.HTTP_STATUS_SERVICE_UNAVAILABLE).json({
      success: false,
      status: 'error',
      service: 'SINACIMN API',
      database: 'MariaDB no disponible',
      timestamp: new Date().toISOString(),
    })
  }
})

export default router
