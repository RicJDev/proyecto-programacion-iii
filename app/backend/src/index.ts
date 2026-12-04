import express from 'express'
import cors from 'cors'
import path from 'path'
import swaggerUi from 'swagger-ui-express'
import YAML from 'yamljs'
import apiRoutes from './routes/api.routes'
import { BACKEND_HOST, BACKEND_PORT } from './config'

const app = express()
const openapiPath = path.resolve(__dirname, '../../../docs/openapi.yaml')
const openapiSpec = YAML.load(openapiPath)

app.use(cors())
app.use(express.json())
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapiSpec))
app.use('/api', apiRoutes)

app.listen(BACKEND_PORT, () => {
  console.log(`server is running at http://${BACKEND_HOST}:${BACKEND_PORT}`)
  console.log(`docs at http://${BACKEND_HOST}:${BACKEND_PORT}/api/docs`)
})
