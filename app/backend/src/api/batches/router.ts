import { Router } from 'express'
import { getBatches } from './controller/getBatches'
import { getBatchById } from './controller/getBatchById'
import { createBatch } from './controller/createBatch'
import { updateBatch } from './controller/updateBatch'
import { deleteBatch } from './controller/deleteBatch'
import { authenticate, hasPermission } from '@middlewares'
import { ADMIN_ROLE } from '@config'

const router = Router()

router.use(authenticate)

router.get('/', hasPermission(ADMIN_ROLE, 'inventory:read'), getBatches)
router.post('/', hasPermission(ADMIN_ROLE, 'inventory:manage'), createBatch)
router.get(
  '/:batchId',
  hasPermission(ADMIN_ROLE, 'inventory:read'),
  getBatchById,
)
router.put(
  '/:batchId',
  hasPermission(ADMIN_ROLE, 'inventory:manage'),
  updateBatch,
)
router.delete(
  '/:batchId',
  hasPermission(ADMIN_ROLE, 'inventory:manage'),
  deleteBatch,
)

export default router
