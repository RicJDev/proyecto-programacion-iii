import { Router } from 'express'
import { login, logout, register } from '../controllers/auth'
import { authenticate } from '../middlewares'

const router = Router()

router.post('/login', login)
router.post('/register', authenticate, register)
router.post('/logout', authenticate, logout)

export default router
