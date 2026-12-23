import { Router } from 'express'
import authRoutes from './auth'
import userRoutes from './users'
import personsRoutes from './persons'
import healthCentersRoutes from './health-centers'
import vaccineCardsRoutes from './vaccine-cards'
import medicalExamsRoutes from './medical-exams'
import medicalExamResultsRoutes from './medical-exam-results'
import batchesRoutes from './batches'
import inventoryRoutes from './inventory'
import shipmentsRoutes from './shipments'
import statsRoutes from './stats'
import healthRoutes from './health'
import vaccineRoutes from './vaccines'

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
router.use('/health', healthRoutes)
router.use('/vaccines', vaccineRoutes)

export default router
