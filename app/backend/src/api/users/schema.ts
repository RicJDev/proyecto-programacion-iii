import { z } from 'zod'

export const createUserSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es requerido'),
  email: z.email('Correo electrónico inválido'),
  password: z.string().min(1, 'La contraseña es requerida'),
  role: z.string().trim().min(1, 'El rol es requerido'),
})

export const updateUserSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es requerido'),
  email: z.email('Correo electrónico inválido'),
  role: z.string().trim().min(1, 'El rol es requerido'),
})

export type CreateUserInput = z.infer<typeof createUserSchema>
export type UpdateUserInput = z.infer<typeof updateUserSchema>
