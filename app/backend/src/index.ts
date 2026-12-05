import express, { type Request, type Response } from 'express'
import { constants } from 'node:http2'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import routes from './routes'
import { notFoundHandler, errorHandler } from './middlewares'
import { prisma } from './config/client'
import { BACKEND_HOST, BACKEND_PORT } from './config'

const app = express()

app.use(helmet())
app.use(cors())
app.use(morgan('dev'))
app.use(express.json())

// Endpoint de estado de la API y conexión con MariaDB
app.get('/api/health', async (_req: Request, res: Response) => {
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

// Router central de la API
app.use('/api', routes)

// Middlewares de manejo de rutas no encontradas (404) y errores globales
app.use(notFoundHandler)
app.use(errorHandler)

app.listen(BACKEND_PORT, () => {
  console.log(`server is running at http://${BACKEND_HOST}:${BACKEND_PORT}`)
})
