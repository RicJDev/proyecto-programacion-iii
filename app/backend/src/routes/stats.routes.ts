import { Router } from 'express'
import { getCoverage, getHealthCentersByBatch } from '../controllers/stats'
import { authenticate, hasPermission } from '../middlewares'

const router = Router()

router.use(authenticate)

router.get('/coverage', hasPermission('admin', 'reports:national', 'reports:regional', 'reports:local'), getCoverage)
router.get('/batch/:batchCode/health-centers', hasPermission('admin', 'reports:national', 'reports:regional', 'reports:local', 'inventory:read'), getHealthCentersByBatch)

export default router
