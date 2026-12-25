import { z } from 'zod'

export const SHIPMENT_STATUSES = [
  'pending',
  'in_transit',
  'received',
  'cancelled',
] as const

export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number]

const STATUS_ALIASES: Record<string, ShipmentStatus> = {
  pending: 'pending',
  pendiente: 'pending',
  in_transit: 'in_transit',
  en_transito: 'in_transit',
  'en tránsito': 'in_transit',
  received: 'received',
  recibido: 'received',
  recibida: 'received',
  entregado: 'received',
  entregada: 'received',
  cancelled: 'cancelled',
  canceled: 'cancelled',
  cancelado: 'cancelled',
  cancelada: 'cancelled',
}

export function normalizeShipmentStatus(
  raw: string | null | undefined,
): ShipmentStatus | null {
  if (!raw) return null
  const key = raw.trim().toLowerCase()
  return STATUS_ALIASES[key] ?? null
}

const shipmentItemSchema = z.object({
  batchId: z.coerce.number().int().positive('batchId inválido'),
  quantity: z.coerce.number().int().positive('La cantidad debe ser mayor a 0'),
})

export const createShipmentSchema = z.object({
  healthCenterId: z.coerce.number().int().positive('healthCenterId inválido'),
  orderCode: z.string().trim().min(1, 'El código de orden es requerido'),
  senderName: z.string().trim().min(1, 'El nombre del remitente es requerido'),
  date: z.coerce.date({ message: 'La fecha es inválida' }).optional(),
  status: z.string().trim().min(1, 'El estatus es inválido').optional(),
  items: z
    .array(shipmentItemSchema)
    .min(1, 'El envío debe incluir al menos un lote'),
})

export const updateShipmentSchema = z.object({
  orderCode: z
    .string()
    .trim()
    .min(1, 'El código de orden es inválido')
    .optional(),
  senderName: z
    .string()
    .trim()
    .min(1, 'El nombre del remitente es inválido')
    .optional(),
  date: z.coerce.date({ message: 'La fecha es inválida' }).optional(),
  status: z.string().trim().min(1, 'El estatus es inválido').optional(),
})

export type CreateShipmentInput = z.infer<typeof createShipmentSchema>
export type UpdateShipmentInput = z.infer<typeof updateShipmentSchema>
