import { Router } from 'express'
import { getCoverage } from './controller/getCoverage'
import { getHealthCentersByBatch } from './controller/getHealthCentersByBatch'
import { authenticate, hasPermission } from '@middlewares'
import { ADMIN_ROLE } from '@config'

const router = Router()

router.use(authenticate)

router.get(
  '/coverage',
  hasPermission(
    ADMIN_ROLE,
    'reports:national',
    'reports:regional',
    'reports:local',
  ),
  getCoverage,
)
router.get(
  '/batch/:batchCode/health-centers',
  hasPermission(
    ADMIN_ROLE,
    'reports:national',
    'reports:regional',
    'reports:local',
    'inventory:read',
  ),
  getHealthCentersByBatch,
)

export default router
