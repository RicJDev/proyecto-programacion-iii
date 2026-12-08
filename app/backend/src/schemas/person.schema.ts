import { z } from 'zod'

export const createPersonSchema = z.object({
  firstName: z.string().trim().min(1, 'El nombre es requerido'),
  lastName: z.string().trim().min(1, 'El apellido es requerido'),
  documentId: z.string().trim().min(1, 'El documento es requerido'),
  birthDate: z.coerce.date({ message: 'La fecha de nacimiento es inválida' }),
  gender: z.string().trim().min(1, 'El género es requerido'),
  address: z.string().trim().optional(),
})

export const updatePersonSchema = createPersonSchema

export type CreatePersonInput = z.infer<typeof createPersonSchema>
export type UpdatePersonInput = z.infer<typeof updatePersonSchema>
