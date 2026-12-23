import { Router } from 'express'
import { checkHealth } from './controller/checkHealth'

const router = Router()

router.use('/', checkHealth)

export default router
