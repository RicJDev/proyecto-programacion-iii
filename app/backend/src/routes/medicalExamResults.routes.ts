import { Router } from 'express'
import {
  getMedicalExamResults,
  getMedicalExamResultById,
  createMedicalExamResult,
  updateMedicalExamResult,
  deleteMedicalExamResult,
} from '../controllers/medicalExamResult'
import { authenticate, hasPermission } from '../middlewares'
import { ADMIN_ROLE } from '../config'

const router = Router()

router.use(authenticate)

router.get('/', hasPermission(ADMIN_ROLE, 'exams:read'), getMedicalExamResults)
router.post(
  '/',
  hasPermission(ADMIN_ROLE, 'exams:create'),
  createMedicalExamResult,
)
router.get(
  '/:resultId',
  hasPermission(ADMIN_ROLE, 'exams:read'),
  getMedicalExamResultById,
)
router.put(
  '/:resultId',
  hasPermission(ADMIN_ROLE, 'exams:create'),
  updateMedicalExamResult,
)
router.delete(
  '/:resultId',
  hasPermission(ADMIN_ROLE, 'exams:create'),
  deleteMedicalExamResult,
)

export default router
