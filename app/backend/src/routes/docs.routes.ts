import { Router } from 'express'
import swaggerUi from 'swagger-ui-express'
import { OPEN_API_PATH } from '../config/variables'

import YAML from 'yamljs'

const router = Router()

const spec = YAML.load(OPEN_API_PATH)
router.use('/', swaggerUi.serve, swaggerUi.setup(spec))

export default router
