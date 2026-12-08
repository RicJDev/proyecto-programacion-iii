import { Request, Response } from 'express'
import { constants } from 'node:http2'
import { prisma } from '../config/client'
import {
  createVaccineCardSchema,
  updateVaccineCardSchema,
  addDoseSchema,
} from '../schemas/vaccineCard.schema'

function firstZodError(error: { issues: { message: string }[] }) {
  return error.issues[0]?.message ?? 'Datos inválidos'
}

function parseNumericId(raw: string, prefix: string) {
  const normalized = raw.startsWith(prefix) ? raw.slice(prefix.length) : raw
  const id = Number(normalized)
  if (!Number.isInteger(id) || id <= 0) return null
  return id
}

function formatDate(date: Date) {
  return date.toISOString().slice(0, 10)
}

function formatDateTime(date: Date) {
  return date.toISOString().slice(0, 10)
}

type ImmunizationWithBatch = {
  healthCenterId: number
  dateTime: Date
  batch: { lotNumber: string; vaccine: { name: string } }
}

function mapDose(im: ImmunizationWithBatch) {
  return {
    vaccine: im.batch.vaccine.name,
    doseNumber: 1,
    appliedAt: formatDateTime(im.dateTime),
    batch: im.batch.lotNumber,
    healthCenterId: `hc_${String(im.healthCenterId).padStart(3, '0')}`,
  }
}

function deriveHealthCenterId(immunizations: { healthCenterId: number }[]) {
  const last = immunizations[immunizations.length - 1]
  return last ? `hc_${String(last.healthCenterId).padStart(3, '0')}` : ''
}

const cardInclude = {
  immunizations: {
    include: { batch: { include: { vaccine: true } } },
    orderBy: { dateTime: 'asc' as const },
  },
} as const


function formatCard(card: any) {
  return {
    code: card.code,
    personId: `per_${String(card.idPerson).padStart(3, '0')}`,
    healthCenterId: deriveHealthCenterId(card.immunizations),
    issuedAt: formatDate(card.emissionDate),
    status: card.status,
    doses: (card.immunizations as ImmunizationWithBatch[]).map((im, idx) => ({
      ...mapDose(im),
      doseNumber: idx + 1,
    })),
  }
}

function formatCardList(card: any) {
  return {
    code: card.code,
    personId: `per_${String(card.idPerson).padStart(3, '0')}`,
    healthCenterId: deriveHealthCenterId(card.immunizations),
    status: card.status,
    doses: (card.immunizations as ImmunizationWithBatch[]).map((im, idx) => ({
      ...mapDose(im),
      doseNumber: idx + 1,
    })),
  }
}

async function getDefaultScheduleId() {
  const schedule = await prisma.vaccinationSchedule.findFirst({
    orderBy: { id: 'asc' },
    select: { id: true },
  })
  return schedule?.id ?? null
}

async function nextCardCode() {
  const year = new Date().getFullYear()
  const count = await prisma.vaccineCard.count()
  return `VC-${year}-${String(count + 1).padStart(4, '0')}`
}

export async function createVaccineCard(req: Request, res: Response): Promise<void> {
  const parsed = createVaccineCardSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const personId = parseNumericId(parsed.data.personId, 'per_')
  const healthCenterId = parseNumericId(parsed.data.healthCenterId, 'hc_')
  if (!personId || !healthCenterId) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: 'personId o healthCenterId inválido',
    })
    return
  }

  const [person, center, scheduleId] = await Promise.all([
    prisma.person.findUnique({ where: { id: personId }, select: { id: true } }),
    prisma.healthCenter.findUnique({ where: { id: healthCenterId }, select: { id: true } }),
    getDefaultScheduleId(),
  ])
  if (!person) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({ error: 'Person not found' })
    return
  }
  if (!center) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({ error: 'Health center not found' })
    return
  }
  if (!scheduleId) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({ error: 'No vaccination schedule configured' })
    return
  }

  const created = await prisma.vaccineCard.create({
    data: {
      code: await nextCardCode(),
      idPerson: personId,
      idVaccinationSchedule: scheduleId,
      status: 'active',
      emissionDate: parsed.data.issuedAt,
    },
    include: cardInclude,
  })

  res.status(constants.HTTP_STATUS_CREATED).json({
    ...formatCard(created),
    healthCenterId: parsed.data.healthCenterId,
  })
}

export async function getVaccineCards(_req: Request, res: Response): Promise<void> {
  const cards = await prisma.vaccineCard.findMany({
    include: cardInclude,
    orderBy: { id: 'asc' },
  })
  res.status(constants.HTTP_STATUS_OK).json(cards.map(formatCardList))
}

export async function getVaccineCardByCode(req: Request, res: Response): Promise<void> {
  const raw = req.params.vaccineCardCode
  const code = Array.isArray(raw) ? raw[0] : (raw ?? '')
  const card = await prisma.vaccineCard.findUnique({
    where: { code },
    include: cardInclude,
  })
  if (!card) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({ error: 'Vaccine card not found' })
    return
  }
  res.status(constants.HTTP_STATUS_OK).json(formatCard(card))
}

export async function updateVaccineCard(req: Request, res: Response): Promise<void> {
  const raw = req.params.vaccineCardCode
  const code = Array.isArray(raw) ? raw[0] : (raw ?? '')
  const parsed = updateVaccineCardSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const healthCenterId = parseNumericId(parsed.data.healthCenterId, 'hc_')
  if (!healthCenterId) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({ error: 'healthCenterId inválido' })
    return
  }

  const existing = await prisma.vaccineCard.findUnique({ where: { code }, select: { id: true } })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({ error: 'Vaccine card not found' })
    return
  }

  const center = await prisma.healthCenter.findUnique({ where: { id: healthCenterId }, select: { id: true } })
  if (!center) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({ error: 'Health center not found' })
    return
  }

  const updated = await prisma.vaccineCard.update({
    where: { code },
    data: { status: parsed.data.status },
    include: cardInclude,
  })

  res.status(constants.HTTP_STATUS_OK).json({
    code: updated.code,
    personId: `per_${String(updated.idPerson).padStart(3, '0')}`,
    healthCenterId: parsed.data.healthCenterId,
    status: updated.status,
    doses: (updated.immunizations as unknown as ImmunizationWithBatch[]).map((im, idx) => ({ ...mapDose(im), doseNumber: idx + 1 })),
  })
}

export async function deleteVaccineCard(req: Request, res: Response): Promise<void> {
  const raw = req.params.vaccineCardCode
  const code = Array.isArray(raw) ? raw[0] : (raw ?? '')
  const existing = await prisma.vaccineCard.findUnique({ where: { code }, select: { id: true } })
  if (!existing) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({ error: 'Vaccine card not found' })
    return
  }
  await prisma.vaccineCard.delete({ where: { code } })
  res.status(constants.HTTP_STATUS_OK).json({ message: 'Vaccine card deleted' })
}

export async function addDose(req: Request, res: Response): Promise<void> {
  const raw = req.params.vaccineCardCode
  const code = Array.isArray(raw) ? raw[0] : (raw ?? '')
  const parsed = addDoseSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({
      error: firstZodError(parsed.error),
    })
    return
  }

  const card = await prisma.vaccineCard.findUnique({
    where: { code },
    include: cardInclude,
  })
  if (!card) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({ error: 'Vaccine card not found' })
    return
  }

  const healthCenterId = parseNumericId(parsed.data.healthCenterId, 'hc_')
  if (!healthCenterId) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({ error: 'healthCenterId inválido' })
    return
  }

  const [center, vaccine] = await Promise.all([
    prisma.healthCenter.findUnique({ where: { id: healthCenterId }, select: { id: true } }),
    prisma.vaccine.findFirst({ where: { name: { equals: parsed.data.vaccine } }, select: { id: true, name: true } }),
  ])
  if (!center) {
    res.status(constants.HTTP_STATUS_NOT_FOUND).json({ error: 'Health center not found' })
    return
  }
  if (!vaccine) {
    res.status(constants.HTTP_STATUS_BAD_REQUEST).json({ error: 'Vaccine not found' })
    return
  }

  let batch = await prisma.batch.findFirst({
    where: { lotNumber: parsed.data.batch, idVaccine: vaccine.id },
    select: { id: true, lotNumber: true },
  })
  if (!batch) {
    batch = await prisma.batch.create({
      data: {
        lotNumber: parsed.data.batch,
        idVaccine: vaccine.id,
        expirationDate: new Date('2030-12-31'),
      },
      select: { id: true, lotNumber: true },
    })
  }

  await prisma.immunization.create({
    data: {
      idVaccineCard: card.id,
      idBatch: batch.id,
      idHealthCenter: healthCenterId,
      dateTime: parsed.data.appliedAt,
    },
  })

  const updated = await prisma.vaccineCard.findUniqueOrThrow({
    where: { code },
    include: cardInclude,
  })

  res.status(constants.HTTP_STATUS_CREATED).json({
    code: updated.code,
    doses: (updated.immunizations as unknown as ImmunizationWithBatch[]).map((im, idx) => ({ ...mapDose(im), doseNumber: idx + 1 })),
  })
}
