import { Router } from 'express'
import {
  getPersons,
  getPersonById,
  createPerson,
  updatePerson,
  deletePerson,
} from '../controllers/person'
import { ADMIN_ROLE } from '../config'
import { authenticate, hasPermission } from '../middlewares'

const router = Router()

router.use(authenticate)

router.get('/', hasPermission(ADMIN_ROLE, 'recipients:read'), getPersons)
router.post('/', hasPermission(ADMIN_ROLE, 'recipients:create'), createPerson)
router.get('/:personId', hasPermission(ADMIN_ROLE, 'recipients:read'), getPersonById)
router.put('/:personId', hasPermission(ADMIN_ROLE, 'recipients:update'), updatePerson)
router.delete('/:personId', hasPermission(ADMIN_ROLE, 'recipients:delete'), deletePerson)

export default router
