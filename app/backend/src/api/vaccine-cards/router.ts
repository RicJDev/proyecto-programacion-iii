import { Router } from 'express'
import { getVaccineCards } from './controller/getVaccineCards'
import { getVaccineCardByCode } from './controller/getVaccineCardByCode'
import { createVaccineCard } from './controller/createVaccineCard'
import { updateVaccineCard } from './controller/updateVaccineCard'
import { deleteVaccineCard } from './controller/deleteVaccineCard'
import { addDose } from './controller/addDose'
import { authenticate, hasPermission } from '@middlewares'
import { ADMIN_ROLE } from '@config'

const router = Router()

router.get(
  '/',
  authenticate,
  hasPermission(ADMIN_ROLE, 'immunizations:read', 'cards:issue'),
  getVaccineCards,
)
router.post(
  '/',
  authenticate,
  hasPermission(ADMIN_ROLE, 'cards:issue'),
  createVaccineCard,
)
router.get('/:vaccineCardCode', getVaccineCardByCode)
router.put(
  '/:vaccineCardCode',
  authenticate,
  hasPermission(ADMIN_ROLE, 'cards:issue'),
  updateVaccineCard,
)
router.delete(
  '/:vaccineCardCode',
  authenticate,
  hasPermission(ADMIN_ROLE, 'cards:issue'),
  deleteVaccineCard,
)
router.post(
  '/:vaccineCardCode/doses',
  authenticate,
  hasPermission(ADMIN_ROLE, 'immunizations:create'),
  addDose,
)

export default router
