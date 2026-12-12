import { z } from 'zod'

export const createInventorySchema = z.object({
  healthCenterId: z.coerce.number().int().positive('healthCenterId inválido'),
  batchId: z.coerce.number().int().positive('batchId inválido'),
  quantityAvailable: z.coerce
    .number()
    .int()
    .nonnegative('La cantidad disponible no puede ser negativa'),
})

export const updateInventorySchema = z.object({
  quantityAvailable: z.coerce
    .number()
    .int()
    .nonnegative('La cantidad disponible no puede ser negativa'),
})

export const adjustInventorySchema = z.object({
  delta: z.coerce
    .number()
    .int()
    .refine((value) => value !== 0, 'delta no puede ser 0'),
})

export type CreateInventoryInput = z.infer<typeof createInventorySchema>
export type UpdateInventoryInput = z.infer<typeof updateInventorySchema>
export type AdjustInventoryInput = z.infer<typeof adjustInventorySchema>
