export function getStr(q: unknown) {
  if (Array.isArray(q)) return String(q[0] ?? '')
  if (q === undefined || q === null) return ''
  return String(q)
}

export function getDate(q: unknown) {
  const s = getStr(q)
  if (!s) return null
  const d = new Date(s)
  return Number.isNaN(d.getTime()) ? null : d
}
