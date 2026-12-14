import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { sessionScope } from './lib/queryClient'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Session />
    </BrowserRouter>
  </StrictMode>,
)

export function Session() {
  const { client, revision } = sessionScope.useSession()
  return (
    <QueryClientProvider key={revision} client={client}>
      <App />
    </QueryClientProvider>
  )
}
