import { Router } from 'express'
import {
  getPersons,
  getPersonById,
  createPerson,
  updatePerson,
  deletePerson,
} from '../controllers/person'
import { authenticate, hasPermission } from '../middlewares'

const router = Router()

router.use(authenticate)

router.get('/', hasPermission('admin', 'recipients:read'), getPersons)
router.post('/', hasPermission('admin', 'recipients:create'), createPerson)
router.get('/:personId', hasPermission('admin', 'recipients:read'), getPersonById)
router.put('/:personId', hasPermission('admin', 'recipients:update'), updatePerson)
router.delete('/:personId', hasPermission('admin', 'recipients:delete'), deletePerson)

export default router
