import { z } from 'zod'

export const createBatchSchema = z.object({
  vaccineId: z.coerce.number().int().positive('vaccineId inválido'),
  lotNumber: z.string().trim().min(1, 'El número de lote es requerido'),
  expirationDate: z.coerce.date({
    message: 'La fecha de expiración es inválida',
  }),
})

export const updateBatchSchema = createBatchSchema

export type CreateBatchInput = z.infer<typeof createBatchSchema>
export type UpdateBatchInput = z.infer<typeof updateBatchSchema>
