import { formatDate } from '@utils'

export function formatInventory(inventory: any) {
  return {
    id: inventory.id,
    healthCenterId: inventory.idHealthCenter,
    healthCenter: inventory.healthCenter
      ? { id: inventory.healthCenter.id, name: inventory.healthCenter.name }
      : undefined,
    batchId: inventory.idBatch,
    batch: inventory.batch
      ? {
          id: inventory.batch.id,
          lotNumber: inventory.batch.lotNumber,
          expirationDate: formatDate(inventory.batch.expirationDate),
          vaccine: inventory.batch.vaccine
            ? {
                id: inventory.batch.vaccine.id,
                name: inventory.batch.vaccine.name,
                type: inventory.batch.vaccine.type,
              }
            : undefined,
        }
      : undefined,
    quantityAvailable: inventory.quantityAvailable,
  }
}

export const include = {
  healthCenter: true,
  batch: { include: { vaccine: true } },
} as const
