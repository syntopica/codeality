import { afterEach, expect, it, vi } from 'vitest'

import { createBrowserFailureSender } from './createBrowserFailureSender'
import { watchBrowserFailures } from './watchBrowserFailures'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

it('sends five errors and rejections per page, and survives a failed send', () => {
  const post = vi.fn<typeof fetch>().mockRejectedValue(new Error('offline'))
  vi.stubGlobal('fetch', post)
  watchBrowserFailures()
  const error = new Error('Ana Perez')
  error.stack = `Error: Ana Perez\n    at ${globalThis.location.origin}/_next/static/chunks/a.js:1:2`

  globalThis.dispatchEvent(new ErrorEvent('error', { error: new Error('x') }))
  globalThis.dispatchEvent(new ErrorEvent('error', { error }))
  for (let sent = 0; sent < 7; sent += 1)
    globalThis.dispatchEvent(
      Object.assign(new Event('unhandledrejection'), { reason: error }),
    )

  expect(post).toHaveBeenCalledTimes(5)
  expect(post.mock.calls[0]).toMatchObject([
    '/api/browser-error',
    { credentials: 'omit' },
  ])
  expect(JSON.stringify(post.mock.calls)).not.toContain('Ana')
})

it('posts to the route below the basePath', () => {
  vi.stubEnv('APP_BASE_PATH', '/shop')
  const post = vi.fn<typeof fetch>().mockResolvedValue(new Response(null))
  vi.stubGlobal('fetch', post)
  const send = createBrowserFailureSender()
  const error = new Error('x')
  error.stack = `Error: x\n    at ${globalThis.location.origin}/shop/_next/static/a.js:1:2`

  void send(error)

  expect(post.mock.calls[0]?.[0]).toBe('/shop/api/browser-error')
})
