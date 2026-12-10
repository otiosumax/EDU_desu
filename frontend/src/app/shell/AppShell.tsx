import { Suspense } from 'react'
import { Outlet } from 'react-router'
import { ForbiddenBridge } from '../../auth/ForbiddenBridge'
import { SessionExpiryBar } from '../../auth/SessionExpiryBar'
import { Boot } from '../../shared/Boot'
import { TopBar } from './TopBar'

export function AppShell() {
  return (
    <div className="app">
      <ForbiddenBridge />
      <TopBar />
      <SessionExpiryBar />
      <main className="app__main">
        <div className="container">
          <Suspense fallback={<Boot />}>
            <Outlet />
          </Suspense>
        </div>
      </main>
    </div>
  )
}
