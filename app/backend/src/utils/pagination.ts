import type { PaginationMeta } from './response'

export interface PaginationParams {
  page: number
  size: number
}

const DEFAULT_PAGE = 1
const DEFAULT_SIZE = 10

function parsePositiveInt(raw: unknown, fallback: number): number | null {
  if (raw === undefined) return fallback
  const value = Array.isArray(raw) ? raw[0] : raw
  if (typeof value !== 'string' || value.trim() === '') return null
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed < 1) return null
  return parsed
}

export function parsePagination(
  query: Record<string, unknown>,
): PaginationParams | null {
  const page = parsePositiveInt(query.page, DEFAULT_PAGE)
  const size = parsePositiveInt(query.size, DEFAULT_SIZE)
  if (page === null || size === null) return null
  return { page, size }
}

export function buildPaginationMeta(
  page: number,
  size: number,
  totalItems: number,
): PaginationMeta {
  return {
    page,
    size,
    totalPages: Math.max(1, Math.ceil(totalItems / size)),
    totalItems,
  }
}
