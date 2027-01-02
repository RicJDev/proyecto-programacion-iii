import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import routes from '@api'
import { notFoundHandler, errorHandler } from '@middlewares'
import { BACKEND_HOST, BACKEND_PORT } from '@config'
import { envelope } from 'ric-response'

const app = express()

app.use(helmet())
app.use(cors())
app.use(morgan('dev'))
app.use(express.json())
app.use(envelope)

app.use('/api', routes)

app.use(notFoundHandler)
app.use(errorHandler)

app.listen(BACKEND_PORT, () => {
  console.log(`server is running at http://${BACKEND_HOST}:${BACKEND_PORT}`)
})
