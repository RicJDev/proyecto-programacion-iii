import { z } from 'zod'

export const createMedicalExamResultSchema = z.object({
  personId: z.coerce.number().int().positive('personId inválido'),
  parameterId: z.coerce.number().int().positive('parameterId inválido'),
  value: z.coerce.number({ message: 'El valor es inválido' }),
  date: z.coerce.date({ message: 'La fecha es inválida' }).optional(),
})

export const updateMedicalExamResultSchema = z.object({
  parameterId: z.coerce
    .number()
    .int()
    .positive('parameterId inválido')
    .optional(),
  value: z.coerce.number({ message: 'El valor es inválido' }).optional(),
  date: z.coerce.date({ message: 'La fecha es inválida' }).optional(),
})

export type CreateMedicalExamResultInput = z.infer<
  typeof createMedicalExamResultSchema
>
export type UpdateMedicalExamResultInput = z.infer<
  typeof updateMedicalExamResultSchema
>
