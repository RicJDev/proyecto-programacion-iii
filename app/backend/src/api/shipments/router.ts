import { Router } from 'express'
import { getShipments } from './controller/getShipments'
import { getShipmentById } from './controller/getShipmentById'
import { createShipment } from './controller/createShipment'
import { updateShipment } from './controller/updateShipment'
import { deleteShipment } from './controller/deleteShipment'
import { authenticate, hasPermission } from '@middlewares'
import { ADMIN_ROLE } from '@config'

const router = Router()

router.use(authenticate)

router.get(
  '/',
  hasPermission(ADMIN_ROLE, 'inventory:read', 'shipments:manage'),
  getShipments,
)
router.post(
  '/',
  hasPermission(ADMIN_ROLE, 'shipments:manage'),
  createShipment,
)
router.get(
  '/:shipmentId',
  hasPermission(ADMIN_ROLE, 'inventory:read', 'shipments:manage'),
  getShipmentById,
)
router.put(
  '/:shipmentId',
  hasPermission(ADMIN_ROLE, 'shipments:manage'),
  updateShipment,
)
router.delete(
  '/:shipmentId',
  hasPermission(ADMIN_ROLE, 'shipments:manage'),
  deleteShipment,
)

export default router
