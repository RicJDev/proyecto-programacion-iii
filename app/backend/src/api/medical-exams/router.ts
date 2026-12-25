import { Router } from 'express'
import { getMedicalExams } from './controller/getMedicalExams'
import { getMedicalExamById } from './controller/getMedicalExamById'
import { createMedicalExam } from './controller/createMedicalExam'
import { updateMedicalExam } from './controller/updateMedicalExam'
import { deleteMedicalExam } from './controller/deleteMedicalExam'
import { createMedicalExamParameter } from './controller/createMedicalExamParameter'
import { updateMedicalExamParameter } from './controller/updateMedicalExamParameter'
import { deleteMedicalExamParameter } from './controller/deleteMedicalExamParameter'
import { authenticate, hasPermission } from '@middlewares'
import { ADMIN_ROLE } from '@config'

const router = Router()

router.use(authenticate)

router.get('/', hasPermission(ADMIN_ROLE, 'exams:read'), getMedicalExams)
router.post('/', hasPermission(ADMIN_ROLE, 'exams:create'), createMedicalExam)
router.get(
  '/:examId',
  hasPermission(ADMIN_ROLE, 'exams:read'),
  getMedicalExamById,
)
router.put(
  '/:examId',
  hasPermission(ADMIN_ROLE, 'exams:create'),
  updateMedicalExam,
)
router.delete(
  '/:examId',
  hasPermission(ADMIN_ROLE, 'exams:create'),
  deleteMedicalExam,
)
router.post(
  '/:examId/parameters',
  hasPermission(ADMIN_ROLE, 'exams:create'),
  createMedicalExamParameter,
)
router.put(
  '/:examId/parameters/:parameterId',
  hasPermission(ADMIN_ROLE, 'exams:create'),
  updateMedicalExamParameter,
)
router.delete(
  '/:examId/parameters/:parameterId',
  hasPermission(ADMIN_ROLE, 'exams:create'),
  deleteMedicalExamParameter,
)

export default router
