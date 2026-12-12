import type { Prisma } from '../generated/prisma/client'

export class StockError extends Error {
  statusCode: number

  constructor(message: string, statusCode = 409) {
    super(message)
    this.name = 'StockError'
    this.statusCode = statusCode
  }
}

export async function increaseStock(
  tx: Prisma.TransactionClient,
  idHealthCenter: number,
  idBatch: number,
  amount: number,
): Promise<number> {
  if (amount <= 0) {
    throw new StockError('La cantidad debe ser mayor a 0', 400)
  }

  const inventory = await tx.inventory.upsert({
    where: { idHealthCenter_idBatch: { idHealthCenter, idBatch } },
    update: { quantityAvailable: { increment: amount } },
    create: { idHealthCenter, idBatch, quantityAvailable: amount },
  })

  return inventory.quantityAvailable
}

export async function decreaseStock(
  tx: Prisma.TransactionClient,
  idHealthCenter: number,
  idBatch: number,
  amount: number,
): Promise<number> {
  if (amount <= 0) {
    throw new StockError('La cantidad debe ser mayor a 0', 400)
  }

  const result = await tx.inventory.updateMany({
    where: { idHealthCenter, idBatch, quantityAvailable: { gte: amount } },
    data: { quantityAvailable: { decrement: amount } },
  })

  if (result.count === 0) {
    const current = await tx.inventory.findUnique({
      where: { idHealthCenter_idBatch: { idHealthCenter, idBatch } },
      select: { quantityAvailable: true },
    })
    if (!current) {
      throw new StockError('No hay inventario para este lote en el centro')
    }
    throw new StockError('Stock insuficiente para este lote en el centro')
  }

  const updated = await tx.inventory.findUnique({
    where: { idHealthCenter_idBatch: { idHealthCenter, idBatch } },
    select: { quantityAvailable: true },
  })

  return updated?.quantityAvailable ?? 0
}

export async function adjustStock(
  tx: Prisma.TransactionClient,
  idHealthCenter: number,
  idBatch: number,
  delta: number,
): Promise<number> {
  if (delta === 0) {
    throw new StockError('delta no puede ser 0', 400)
  }

  return delta > 0
    ? increaseStock(tx, idHealthCenter, idBatch, delta)
    : decreaseStock(tx, idHealthCenter, idBatch, Math.abs(delta))
}
