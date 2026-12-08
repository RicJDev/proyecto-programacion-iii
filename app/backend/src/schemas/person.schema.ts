import { z } from 'zod'

export const createPersonSchema = z.object({
  firstName: z.string().trim().min(1, 'El nombre es requerido'),
  secondName: z.string().trim().optional().nullable(),
  lastName: z.string().trim().min(1, 'El apellido es requerido'),
  secondLastName: z.string().trim().optional().nullable(),
  identificationNumber: z.string().trim().optional().nullable(),
  birthday: z.coerce.date({ message: 'La fecha de nacimiento es inválida' }),
  genre: z.string().trim().min(1, 'El género es requerido'),
  weight: z.coerce.number().nonnegative().optional(),
})

export const updatePersonSchema = createPersonSchema

export type CreatePersonInput = z.infer<typeof createPersonSchema>
export type UpdatePersonInput = z.infer<typeof updatePersonSchema>
