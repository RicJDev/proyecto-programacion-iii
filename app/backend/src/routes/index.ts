import { Router } from 'express'
import authRoutes from './auth.routes'
import userRoutes from './users.routes'
import personsRoutes from './persons.routes'
import healthCentersRoutes from './healthCenters.routes'
import vaccineCardsRoutes from './vaccineCards.routes'
import statsRoutes from './stats.routes'
import docsRoutes from './docs.routes'
import healthRoutes from './health.routes'

const router = Router()

router.use('/auth', authRoutes)
router.use('/users', userRoutes)
router.use('/persons', personsRoutes)
router.use('/health-centers', healthCentersRoutes)
router.use('/vaccine-cards', vaccineCardsRoutes)
router.use('/stats', statsRoutes)
router.use('/docs', docsRoutes)
router.use('/health', healthRoutes)

export default router
