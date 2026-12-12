export function formatPerson(person: {
  id: number
  firstName: string
  secondName: string | null
  lastName: string
  secondLastName: string | null
  identificationNumber: string | null
  birthday: Date
  genre: string
  weight: unknown
}) {
  return {
    id: person.id,
    firstName: person.firstName,
    secondName: person.secondName,
    lastName: person.lastName,
    secondLastName: person.secondLastName,
    identificationNumber: person.identificationNumber,
    birthday: person.birthday,
    genre: person.genre,
    weight: Number(person.weight),
  }
}
