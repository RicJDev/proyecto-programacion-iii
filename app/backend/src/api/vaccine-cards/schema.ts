import { z } from 'zod'

export const createVaccineCardSchema = z.object({
  personId: z.coerce.number().int().positive('personId es requerido'),
  healthCenterId: z.coerce
    .number()
    .int()
    .positive('healthCenterId es requerido'),
  issuedAt: z.coerce.date({ message: 'issuedAt inválido' }),
})

export const updateVaccineCardSchema = z.object({
  healthCenterId: z.coerce
    .number()
    .int()
    .positive('healthCenterId es requerido'),
  status: z.string().trim().min(1, 'status es requerido'),
})

export const addDoseSchema = z.object({
  vaccine: z.string().trim().min(1, 'vaccine es requerido'),
  doseNumber: z.coerce.number().int().positive('doseNumber inválido'),
  appliedAt: z.coerce.date({ message: 'appliedAt inválido' }),
  batch: z.string().trim().min(1, 'batch es requerido'),
  healthCenterId: z.coerce
    .number()
    .int()
    .positive('healthCenterId es requerido'),
})

export type CreateVaccineCardInput = z.infer<typeof createVaccineCardSchema>
export type UpdateVaccineCardInput = z.infer<typeof updateVaccineCardSchema>
export type AddDoseInput = z.infer<typeof addDoseSchema>
