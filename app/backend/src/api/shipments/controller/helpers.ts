export function formatShipment(shipment: any) {
  return {
    id: shipment.id,
    healthCenterId: shipment.idCenter,
    healthCenter: shipment.healthCenter
      ? { id: shipment.healthCenter.id, name: shipment.healthCenter.name }
      : undefined,
    orderCode: shipment.orderCode,
    senderName: shipment.senderName,
    date: shipment.date.toISOString(),
    status: shipment.status,
    items: (shipment.shipmentItems ?? []).map((item: any) => ({
      id: item.id,
      batchId: item.idBatch,
      lotNumber: item.batch?.lotNumber,
      vaccine: item.batch?.vaccine
        ? {
            id: item.batch.vaccine.id,
            name: item.batch.vaccine.name,
            type: item.batch.vaccine.type,
          }
        : undefined,
      quantity: item.quantity,
    })),
  }
}

export const include = {
  healthCenter: true,
  shipmentItems: { include: { batch: { include: { vaccine: true } } } },
} as const
