import { Outlet } from 'react-router'
import { Header } from '../components/Header'
import { Aside } from '../components/Aside'
import { Button } from '../components/ui/Button'
import { useAuth } from '../context/AuthContext'
import { Content } from '../components/Content'

export function MainLayout() {
  const { user, logout } = useAuth()

  return (
    <div className='flex min-h-screen w-full bg-bg text-surface-text'>
      <Aside />

      <div className='flex w-full flex-col'>
        <Header
          userName={user?.name}
          actions={
            <Button variant='ghost' size='sm' onClick={logout}>
              Salir
            </Button>
          }
        />
        <Content>
          <Outlet />
        </Content>
      </div>
    </div>
  )
}
