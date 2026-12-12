export function formatResult(result: any) {
  const min = Number(result.medicalExamParameter.min)
  const max = Number(result.medicalExamParameter.max)
  const value = Number(result.value)
  return {
    id: result.id,
    personId: result.idPerson,
    person: result.person
      ? {
          id: result.person.id,
          firstName: result.person.firstName,
          lastName: result.person.lastName,
          identificationNumber: result.person.identificationNumber,
        }
      : undefined,
    parameterId: result.idMedicalExamParameter,
    parameter: {
      id: result.medicalExamParameter.id,
      min,
      max,
      exam: {
        id: result.medicalExamParameter.medicalExam.id,
        name: result.medicalExamParameter.medicalExam.name,
      },
    },
    value,
    date: result.date.toISOString(),
    outOfRange: value < min || value > max,
  }
}

export const include = {
  person: true,
  medicalExamParameter: { include: { medicalExam: true } },
} as const
