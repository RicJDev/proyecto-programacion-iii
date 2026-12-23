import { Router } from 'express'
import { getUsers } from './controller/getUsers'
import { getUserById } from './controller/getUserById'
import { createUser } from './controller/createUser'
import { updateUser } from './controller/updateUser'
import { deleteUser } from './controller/deleteUser'
import { authenticate, hasPermission } from '@middlewares'
import { ADMIN_ROLE } from '@config'

const router = Router()

router.use(authenticate)

router.get('/', hasPermission(ADMIN_ROLE, 'users:read'), getUsers)
router.post('/', hasPermission(ADMIN_ROLE, 'users:create'), createUser)
router.get('/:userId', hasPermission(ADMIN_ROLE, 'users:read'), getUserById)
router.put('/:userId', hasPermission(ADMIN_ROLE, 'users:update'), updateUser)
router.delete('/:userId', hasPermission(ADMIN_ROLE, 'users:delete'), deleteUser)

export default router
