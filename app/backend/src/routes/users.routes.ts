import { Router } from 'express'
import {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
} from '../controllers/user'
import { authenticate, hasPermission } from '../middlewares'
import { ADMIN_ROLE } from '../config'

const router = Router()

router.use(authenticate)

router.get('/', hasPermission(ADMIN_ROLE, 'users:read'), getUsers)
router.post('/', hasPermission(ADMIN_ROLE, 'users:create'), createUser)
router.get('/:userId', hasPermission(ADMIN_ROLE, 'users:read'), getUserById)
router.put('/:userId', hasPermission(ADMIN_ROLE, 'users:update'), updateUser)
router.delete('/:userId', hasPermission(ADMIN_ROLE, 'users:delete'), deleteUser)

export default router
