export function formatExam(exam: any) {
  return {
    id: exam.id,
    name: exam.name,
    description: exam.description,
    parameters: (exam.parameters ?? []).map((parameter: any) => ({
      id: parameter.id,
      min: Number(parameter.min),
      max: Number(parameter.max),
    })),
  }
}

export const include = {
  parameters: { orderBy: { id: 'asc' as const } },
} as const
