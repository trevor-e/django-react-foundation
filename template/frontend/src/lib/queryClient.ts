import { createSessionScope } from 'react-vite-foundation'
import { QueryClient } from '@tanstack/react-query'

export const sessionScope = createSessionScope(createClient)

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
      },
    },
  })
}
