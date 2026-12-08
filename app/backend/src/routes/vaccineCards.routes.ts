import { Router } from 'express'
import {
  getVaccineCards,
  getVaccineCardByCode,
  createVaccineCard,
  updateVaccineCard,
  deleteVaccineCard,
  addDose,
} from '../controllers/vaccineCard'
import { authenticate, hasPermission } from '../middlewares'

const router = Router()

router.get('/', authenticate, hasPermission('admin', 'immunizations:read', 'cards:issue'), getVaccineCards)
router.post('/', authenticate, hasPermission('admin', 'cards:issue'), createVaccineCard)
router.get('/:vaccineCardCode', getVaccineCardByCode)
router.put('/:vaccineCardCode', authenticate, hasPermission('admin', 'cards:issue'), updateVaccineCard)
router.delete('/:vaccineCardCode', authenticate, hasPermission('admin', 'cards:issue'), deleteVaccineCard)
router.post('/:vaccineCardCode/doses', authenticate, hasPermission('admin', 'immunizations:create'), addDose)

export default router
