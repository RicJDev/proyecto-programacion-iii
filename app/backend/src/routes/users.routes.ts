import { Router } from 'express'
import {
  getUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
} from '../controllers/user'
import { authenticate, hasPermission } from '../middlewares'

const router = Router()

router.use(authenticate)

router.get('/', hasPermission('admin', 'users:read'), getUsers)
router.post('/', hasPermission('admin', 'users:create'), createUser)
router.get('/:userId', hasPermission('admin', 'users:read'), getUserById)
router.put('/:userId', hasPermission('admin', 'users:update'), updateUser)
router.delete('/:userId', hasPermission('admin', 'users:delete'), deleteUser)

export default router
