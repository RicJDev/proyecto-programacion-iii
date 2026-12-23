export type HCWithParish = {
  id: number
  name: string
  address: string
  idParish: number
  parish: {
    name: string
    municipality: { name: string; state: { name: string } }
  }
}

export function formatHC(hc: HCWithParish) {
  return {
    id: hc.id,
    name: hc.name,
    address: hc.address,
    idParish: hc.idParish,
    parish: hc.parish.name,
    municipality: hc.parish.municipality.name,
    state: hc.parish.municipality.state.name,
  }
}

export const include = {
  parish: { include: { municipality: { include: { state: true } } } },
} as const
