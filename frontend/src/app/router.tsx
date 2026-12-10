import { Navigate, createBrowserRouter } from 'react-router'
import { RequireAuth } from '../auth/RequireAuth'
import { Boot } from '../shared/Boot'
import { AppShell } from './shell/AppShell'

const dev = import.meta.env.DEV

export const router = createBrowserRouter([
  {
    HydrateFallback: Boot,
    children: [
      {
        path: 'login',
        lazy: async () => ({ Component: (await import('../routes/Login')).default }),
      },
      {
        element: <RequireAuth />,
        children: [
          {
            path: '/',
            element: <AppShell />,
            children: [
              {
                index: true,
                lazy: async () => ({ Component: (await import('../routes/Programs')).default }),
              },
              ...(dev
                ? [
                    {
                      path: 'styleguide',
                      lazy: async () => ({ Component: (await import('../routes/StyleGuide')).default }),
                    },
                  ]
                : []),
              {
                path: 'programs/:id/versions',
                lazy: async () => ({ Component: (await import('../routes/Versions')).default }),
              },
              {
                path: 'programs/:id/schedule',
                lazy: async () => ({ Component: (await import('../routes/ProgramSchedule')).default }),
              },
              {
                path: 'programs/:id/structure',
                lazy: async () => ({ Component: (await import('../routes/ProgramStructure')).default }),
              },
              {
                path: 'catalogs',
                element: <Navigate to="/catalogs/disciplines" replace />,
              },
              {
                path: 'catalogs/:kind',
                lazy: async () => ({ Component: (await import('../routes/Catalog')).default }),
              },
              {
                path: 'imports',
                lazy: async () => ({ Component: (await import('../routes/Imports')).default }),
              },
              {
                path: 'denied',
                lazy: async () => ({ Component: (await import('../routes/Denied')).default }),
              },
              {
                path: '*',
                lazy: async () => ({ Component: (await import('../routes/NotFound')).default }),
              },
            ],
          },
        ],
      },
    ],
  },
])
