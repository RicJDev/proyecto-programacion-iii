import { Router } from 'express'
import { getInventory } from './controller/getInventory'
import { getInventoryById } from './controller/getInventoryById'
import { createInventory } from './controller/createInventory'
import { updateInventory } from './controller/updateInventory'
import { adjustInventory } from './controller/adjustInventory'
import { deleteInventory } from './controller/deleteInventory'
import { authenticate, hasPermission } from '@middlewares'
import { ADMIN_ROLE } from '@config'

const router = Router()

router.use(authenticate)

router.get('/', hasPermission(ADMIN_ROLE, 'inventory:read'), getInventory)
router.post('/', hasPermission(ADMIN_ROLE, 'inventory:manage'), createInventory)
router.get(
  '/:inventoryId',
  hasPermission(ADMIN_ROLE, 'inventory:read'),
  getInventoryById,
)
router.put(
  '/:inventoryId',
  hasPermission(ADMIN_ROLE, 'inventory:manage'),
  updateInventory,
)
router.post(
  '/:inventoryId/adjust',
  hasPermission(ADMIN_ROLE, 'inventory:manage'),
  adjustInventory,
)
router.delete(
  '/:inventoryId',
  hasPermission(ADMIN_ROLE, 'inventory:manage'),
  deleteInventory,
)

export default router
