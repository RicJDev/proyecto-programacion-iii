import { formatDate } from '@utils'

export function formatBatch(batch: any) {
  return {
    id: batch.id,
    vaccineId: batch.idVaccine,
    vaccine: batch.vaccine
      ? {
          id: batch.vaccine.id,
          name: batch.vaccine.name,
          type: batch.vaccine.type,
        }
      : undefined,
    lotNumber: batch.lotNumber,
    expirationDate: formatDate(batch.expirationDate),
  }
}

export const include = { vaccine: true } as const
