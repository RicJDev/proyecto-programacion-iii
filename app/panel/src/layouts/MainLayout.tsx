import { Outlet } from 'react-router'
import { Header } from '../components/Header'
import { Aside } from '../components/Aside'
import { Content } from '../components/Content'

export function MainLayout() {
  return (
    <div className='flex min-h-screen w-full bg-bg text-surface-text'>
      <Aside />

      <div className='flex w-full flex-col'>
        <Header />
        <Content>
          <Outlet />
        </Content>
      </div>
    </div>
  )
}
