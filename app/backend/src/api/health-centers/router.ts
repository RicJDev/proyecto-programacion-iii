import { Router } from 'express'
import { getHealthCenters } from './controller/getHealthCenters'
import { getHealthCenterById } from './controller/getHealthCenterById'
import { createHealthCenter } from './controller/createHealthCenter'
import { updateHealthCenter } from './controller/updateHealthCenter'
import { deleteHealthCenter } from './controller/deleteHealthCenter'
import { authenticate, hasPermission } from '@middlewares'
import { ADMIN_ROLE } from '@config'

const router = Router()

router.use(authenticate)

router.get('/', hasPermission(ADMIN_ROLE, 'centers:read'), getHealthCenters)
router.post(
  '/',
  hasPermission(ADMIN_ROLE, 'centers:create'),
  createHealthCenter,
)
router.get(
  '/:healthCenterId',
  hasPermission(ADMIN_ROLE, 'centers:read'),
  getHealthCenterById,
)
router.put(
  '/:healthCenterId',
  hasPermission(ADMIN_ROLE, 'centers:update'),
  updateHealthCenter,
)
router.delete(
  '/:healthCenterId',
  hasPermission(ADMIN_ROLE, 'centers:delete'),
  deleteHealthCenter,
)

export default router
