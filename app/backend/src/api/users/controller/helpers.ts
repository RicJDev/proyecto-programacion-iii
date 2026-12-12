export function formatUser(user: {
  id: number
  name: string
  email: string
  roles: { name: string }[]
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.roles[0]?.name ?? '',
  }
}
