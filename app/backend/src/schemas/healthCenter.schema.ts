import { z } from 'zod'

export const createHealthCenterSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es requerido'),
  code: z.string().trim().min(1, 'El código es requerido'),
  address: z.string().trim().min(1, 'La dirección es requerida'),
  phone: z.string().trim().optional(),
  state: z.string().trim().min(1, 'El estado es requerido'),
  idParish: z.coerce.number().int().positive().optional(),
})

export const updateHealthCenterSchema = createHealthCenterSchema

export type CreateHealthCenterInput = z.infer<typeof createHealthCenterSchema>
export type UpdateHealthCenterInput = z.infer<typeof updateHealthCenterSchema>
