import { prisma } from '@config/client'
import { formatDate } from '@utils'

export function parseNumericId(raw: number | string) {
  const id = typeof raw === 'number' ? raw : Number(raw)
  if (!Number.isInteger(id) || id <= 0) return null
  return id
}

export type ImmunizationWithBatch = {
  healthCenterId: number
  dateTime: Date
  batch: { lotNumber: string; vaccine: { name: string } }
}

export function mapDose(im: ImmunizationWithBatch) {
  return {
    vaccine: im.batch.vaccine.name,
    doseNumber: 1,
    appliedAt: formatDate(im.dateTime),
    batch: im.batch.lotNumber,
    healthCenterId: im.healthCenterId,
  }
}

export function deriveHealthCenterId(
  immunizations: { healthCenterId: number }[],
) {
  const last = immunizations[immunizations.length - 1]
  return last ? last.healthCenterId : null
}

export const cardInclude = {
  immunizations: {
    include: { batch: { include: { vaccine: true } } },
    orderBy: { dateTime: 'asc' as const },
  },
} as const

export function formatCard(card: any) {
  return {
    code: card.code,
    personId: card.idPerson,
    healthCenterId: deriveHealthCenterId(card.immunizations),
    issuedAt: formatDate(card.emissionDate),
    status: card.status,
    doses: (card.immunizations as ImmunizationWithBatch[]).map((im, idx) => ({
      ...mapDose(im),
      doseNumber: idx + 1,
    })),
  }
}

export function formatCardList(card: any) {
  return {
    code: card.code,
    personId: card.idPerson,
    healthCenterId: deriveHealthCenterId(card.immunizations),
    status: card.status,
    doses: (card.immunizations as ImmunizationWithBatch[]).map((im, idx) => ({
      ...mapDose(im),
      doseNumber: idx + 1,
    })),
  }
}

export async function getDefaultScheduleId() {
  const schedule = await prisma.vaccinationSchedule.findFirst({
    orderBy: { id: 'asc' },
    select: { id: true },
  })
  return schedule?.id ?? null
}

export async function nextCardCode() {
  const year = new Date().getFullYear()
  const count = await prisma.vaccineCard.count()
  return `VC-${year}-${String(count + 1).padStart(4, '0')}`
}
