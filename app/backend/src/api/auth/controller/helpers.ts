export function formatUser(user: {
  id: number
  name: string
  email: string
  roles: { name: string; permissions: { name: string }[] }[]
}) {
  const permissions = [
    ...new Set(
      user.roles.flatMap((role) => role.permissions.map((p) => p.name)),
    ),
  ]

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.roles[0]?.name ?? '',
    permissions,
  }
}
