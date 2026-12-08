import { Router } from 'express'
import {
  getHealthCenters,
  getHealthCenterById,
  createHealthCenter,
  updateHealthCenter,
  deleteHealthCenter,
} from '../controllers/healthCenter'
import { authenticate, hasPermission } from '../middlewares'

const router = Router()

router.use(authenticate)

router.get('/', hasPermission('admin', 'centers:read'), getHealthCenters)
router.post('/', hasPermission('admin', 'centers:create'), createHealthCenter)
router.get('/:healthCenterId', hasPermission('admin', 'centers:read'), getHealthCenterById)
router.put('/:healthCenterId', hasPermission('admin', 'centers:update'), updateHealthCenter)
router.delete('/:healthCenterId', hasPermission('admin', 'centers:delete'), deleteHealthCenter)

export default router
