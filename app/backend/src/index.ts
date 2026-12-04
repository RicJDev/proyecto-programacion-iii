import express, {
  type NextFunction,
  type Request,
  type Response,
} from 'express'
import { constants } from 'node:http2'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import routes from './routes'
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

// Manejador de rutas no encontradas (404)
app.use((req: Request, res: Response) => {
  res.status(constants.HTTP_STATUS_NOT_FOUND).json({
    success: false,
    message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
  })
})

// Middleware global de manejo de errores
app.use(
  (
    err: Error & { status?: number; statusCode?: number },
    _req: Request,
    res: Response,
    _next: NextFunction,
  ) => {
    console.error('Error no controlado:', err)
    const statusCode =
      err.statusCode ?? err.status ?? constants.HTTP_STATUS_INTERNAL_SERVER_ERROR

    res.status(statusCode).json({
      success: false,
      message: err.message || 'Error interno del servidor',
      ...(process.env.NODE_ENV !== 'production' ? { stack: err.stack } : {}),
    })
  },
)

app.listen(BACKEND_PORT, () => {
  console.log(`server is running at http://${BACKEND_HOST}:${BACKEND_PORT}`)
})
