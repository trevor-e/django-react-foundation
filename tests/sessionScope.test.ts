import { afterEach, expect, it, vi } from 'vitest'
import { createSessionScope } from '../src/sessionScope'
import { createApiClient } from '../src/apiClient'
import { createMemoryTokenStorage } from '../src/tokenStorage'

afterEach(() => vi.unstubAllGlobals())

it('isolates late writes and observes another tab before its storage event', () => {
  const storage = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => storage.set(k, v),
  })
  const first = createSessionScope(() => new Map())
  const second = createSessionScope(() => new Map())
  const old = second.getSnapshot().client
  old.set('profile', 'A')
  first.change()
  second.revision()
  expect(old.size).toBe(0)
  old.set('profile', 'late callback')
  expect(second.getSnapshot().client.has('profile')).toBe(false)
})

it.each([200, 401, 403])('discards a late %i without retrying or signing out the next user', async (status) => {
  const scope = createSessionScope(() => new Map())
  const onAuthFailure = vi.fn()
  const client = createApiClient({
    baseUrl: '', sessionScope: scope, onAuthFailure,
    session: { getCsrfToken: () => 'token', setCsrfToken: vi.fn() },
  })
  const fetch = vi.fn().mockResolvedValue(new Response('{"detail":"csrf"}', { status }))
  vi.stubGlobal('fetch', fetch)
  const saving = client.request('/save', { method: 'POST' })
  scope.change()
  await expect(saving).rejects.toMatchObject({ name: 'AbortError' })
  expect(fetch).toHaveBeenCalledOnce()
  expect(onAuthFailure).not.toHaveBeenCalled()
})

it('does not overwrite the next login with a late JWT refresh', async () => {
  const scope = createSessionScope(() => new Map())
  const tokens = createMemoryTokenStorage()
  tokens.setTokens({ accessToken: 'A', refreshToken: 'refresh-A' })
  const client = createApiClient({ baseUrl: '', sessionScope: scope, tokenStorage: tokens })
  const fetch = vi.fn().mockResolvedValueOnce(new Response(null, { status: 401 }))
    .mockImplementationOnce(() => {
      tokens.setTokens({ accessToken: 'B', refreshToken: 'refresh-B' })
      scope.change()
      return Response.json({ access_token: 'late-A' })
    })
  vi.stubGlobal('fetch', fetch)
  await expect(client.request('/me')).rejects.toMatchObject({ name: 'AbortError' })
  expect(tokens.getAccessToken()).toBe('B')
  expect(fetch).toHaveBeenCalledTimes(2)
})
