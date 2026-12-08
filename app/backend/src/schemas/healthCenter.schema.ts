import { z } from 'zod'

export const createHealthCenterSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es requerido'),
  address: z.string().trim().min(1, 'La dirección es requerida'),
  idParish: z.coerce.number().int().positive('idParish inválido'),
})

export const updateHealthCenterSchema = createHealthCenterSchema

export type CreateHealthCenterInput = z.infer<typeof createHealthCenterSchema>
export type UpdateHealthCenterInput = z.infer<typeof updateHealthCenterSchema>
