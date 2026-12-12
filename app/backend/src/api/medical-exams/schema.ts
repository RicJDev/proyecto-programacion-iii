import { z } from 'zod'

export const examParameterSchema = z
  .object({
    min: z.coerce.number(),
    max: z.coerce.number(),
  })
  .refine((value) => value.max >= value.min, {
    message: 'max debe ser mayor o igual a min',
  })

export const createMedicalExamSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es requerido'),
  description: z.string().trim().optional().nullable(),
  parameters: z.array(examParameterSchema).optional(),
})

export const updateMedicalExamSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es requerido').optional(),
  description: z.string().trim().optional().nullable(),
})

export const createMedicalExamParameterSchema = examParameterSchema

export const updateMedicalExamParameterSchema = examParameterSchema

export type CreateMedicalExamInput = z.infer<typeof createMedicalExamSchema>
export type UpdateMedicalExamInput = z.infer<typeof updateMedicalExamSchema>
export type CreateMedicalExamParameterInput = z.infer<
  typeof createMedicalExamParameterSchema
>
export type UpdateMedicalExamParameterInput = z.infer<
  typeof updateMedicalExamParameterSchema
>
