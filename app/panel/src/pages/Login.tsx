import { useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { useAuth } from '../context/AuthContext'

interface LocationState {
  from?: { pathname?: string }
}

export function Login() {
  const { login, isAuthenticated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const redirectTo =
    (location.state as LocationState | null)?.from?.pathname ?? '/dashboard'

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    setLoading(true)

    try {
      await login({ email, password })
      navigate(redirectTo, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className='flex min-h-screen w-full items-center justify-center bg-bg p-4'>
      <div className='w-full max-w-sm border border-border bg-surface'>
        <div className='border-b border-border bg-surface-alt px-6 py-5'>
          <h1 className='text-base font-semibold tracking-wide text-surface-text'>
            Panel Administrativo
          </h1>
          <p className='mt-1 text-xs text-text-muted'>
            Inicia sesión con tu cuenta institucional.
          </p>
        </div>

        <form onSubmit={handleSubmit} className='flex flex-col gap-4 p-6'>
          <Input
            label='Correo electrónico'
            type='email'
            name='email'
            autoComplete='email'
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />

          <Input
            label='Contraseña'
            type='password'
            name='password'
            autoComplete='current-password'
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />

          {error ? (
            <p className='border border-danger bg-danger-soft px-3 py-2 text-xs text-danger'>
              {error}
            </p>
          ) : null}

          <Button type='submit' className='w-full' disabled={loading}>
            {loading ? 'Ingresando…' : 'Ingresar'}
          </Button>
        </form>
      </div>
    </div>
  )
}
