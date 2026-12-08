import { Router } from 'express'
import authRoutes from './auth.routes'
import userRoutes from './users.routes'
import personsRoutes from './persons.routes'
import healthCentersRoutes from './healthCenters.routes'
import vaccineCardsRoutes from './vaccineCards.routes'
import statsRoutes from './stats.routes'
import docsRoutes from './docs.routes'
import healthRoutes from './health.routes'

// Futuros módulos de rutas:
// import centersRoutes from './centers.routes'
// import vaccinesRoutes from './vaccines.routes'
// import immunizationsRoutes from './immunizations.routes'

const router = Router()

// Módulos activos
router.use('/auth', authRoutes)
router.use('/users', userRoutes)
router.use('/persons', personsRoutes)
router.use('/health-centers', healthCentersRoutes)
router.use('/vaccine-cards', vaccineCardsRoutes)
router.use('/stats', statsRoutes)
router.use('/docs', docsRoutes)
router.use('/health', healthRoutes)

// Futuros módulos por montar:
// router.use('/centers', centersRoutes)
// router.use('/vaccines', vaccinesRoutes)
// router.use('/immunizations', immunizationsRoutes)

export default router
