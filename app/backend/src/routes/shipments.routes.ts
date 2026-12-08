import { Router } from 'express'
import {
  getShipments,
  getShipmentById,
  createShipment,
  updateShipment,
  deleteShipment,
} from '../controllers/shipment'
import { authenticate, hasPermission } from '../middlewares'
import { ADMIN_ROLE } from '../config'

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
