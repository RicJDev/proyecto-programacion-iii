export function parseId(raw: string | string[] | undefined) {
  const value = Array.isArray(raw) ? raw[0] : raw
  if (value === undefined) return null
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) return null
  return id
}
