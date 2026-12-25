import { STATUS_CODES } from 'node:http'
import { constants } from 'node:http2'

export interface PaginationMeta {
  page: number
  size: number
  totalPages: number
  totalItems: number
}

export interface ApiErrorMeta {
  code: string
  timestamp: string
}

export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T | null
  pagination?: PaginationMeta
  error?: ApiErrorMeta
}

export function ok<T>(
  message: string,
  data: T,
  pagination?: PaginationMeta,
): ApiResponse<T> {
  return {
    success: true,
    message: message,
    data: data,
    pagination: pagination,
  }
}

export function failed(statusCode: number, message: string): ApiResponse<null> {
  return {
    success: false,
    message: message,
    data: null,
    error: {
      code: STATUS_CODES[statusCode] ?? '',
      timestamp: new Date().toISOString(),
    },
  }
}

export const genericInternalServerError = failed(
  constants.HTTP_STATUS_INTERNAL_SERVER_ERROR,
  'Error interno en el servidor',
)
