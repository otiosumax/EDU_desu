import { useState, type ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StyleProvider } from '@ant-design/cssinjs'
import { ConfigProvider } from 'antd'
import ruRU from 'antd/locale/ru_RU'
import dayjs from 'dayjs'
import 'dayjs/locale/ru'
import '../i18n'
import { RouterProvider } from 'react-router'
import { AuthProvider } from '../auth/AuthProvider'
import { antdTheme } from './antd-theme'
import { router } from './router'

dayjs.locale('ru')

// Прод может прийти со строгим CSP: nonce берётся из мета-тега, который ставит сервер.
const cspNonce = document.querySelector<HTMLMetaElement>('meta[name="csp-nonce"]')?.content

export function Providers({ children }: { children?: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: 2, staleTime: 15_000, refetchOnWindowFocus: true },
          // Мутации не повторяются: повтор POST создаёт второй job и второй вызов модели.
          mutations: { retry: 0 },
        },
      }),
  )

  return (
    <StyleProvider layer>
      <ConfigProvider locale={ruRU} theme={antdTheme} csp={{ nonce: cspNonce }}>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>{children ?? <RouterProvider router={router} />}</AuthProvider>
        </QueryClientProvider>
      </ConfigProvider>
    </StyleProvider>
  )
}
