import type { Permission } from './permissions'

export interface AuthUser {
  id: number
  name: string
  email: string
  role: string
  permissions: Permission[]
}

export interface AuthSession {
  token: string
  user: AuthUser
}

export interface LoginCredentials {
  email: string
  password: string
}

export interface LoginResponse {
  token: string
  user: AuthUser
}
