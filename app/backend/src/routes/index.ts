import { Router } from 'express'
import authRoutes from './auth.routes'
import userRoutes from './users.routes'
import personsRoutes from './persons.routes'
import healthCentersRoutes from './healthCenters.routes'
import vaccineCardsRoutes from './vaccineCards.routes'
import medicalExamsRoutes from './medicalExams.routes'
import medicalExamResultsRoutes from './medicalExamResults.routes'
import batchesRoutes from './batches.routes'
import inventoryRoutes from './inventory.routes'
import shipmentsRoutes from './shipments.routes'
import statsRoutes from './stats.routes'
import docsRoutes from './docs.routes'
import healthRoutes from './health.routes'
import vaccineRoutes from './vaccines.routes'

const router = Router()

router.use('/auth', authRoutes)
router.use('/users', userRoutes)
router.use('/persons', personsRoutes)
router.use('/health-centers', healthCentersRoutes)
router.use('/vaccine-cards', vaccineCardsRoutes)
router.use('/medical-exams', medicalExamsRoutes)
router.use('/medical-exam-results', medicalExamResultsRoutes)
router.use('/batches', batchesRoutes)
router.use('/inventory', inventoryRoutes)
router.use('/shipments', shipmentsRoutes)
router.use('/stats', statsRoutes)
router.use('/docs', docsRoutes)
router.use('/health', healthRoutes)
router.use('/vaccines', vaccineRoutes)

export default router
