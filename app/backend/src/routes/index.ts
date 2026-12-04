import { Router } from 'express'
import authRoutes from './auth.routes'
import userRoutes from './users.routes'

// Futuros módulos de rutas:
// import centersRoutes from './centers.routes'
// import vaccinesRoutes from './vaccines.routes'
// import immunizationsRoutes from './immunizations.routes'

const router = Router()

// Módulos activos
router.use('/auth', authRoutes)
router.use('/users', userRoutes)

// Futuros módulos por montar:
// router.use('/centers', centersRoutes)
// router.use('/vaccines', vaccinesRoutes)
// router.use('/immunizations', immunizationsRoutes)

export default router
