// @vitest-environment node
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { browserFailureWindows } from './browserFailureWindows'
import { receiveBrowserFailure } from './receiveBrowserFailure'
import { reportFailure } from './reportFailure'

vi.mock('./reportFailure', () => ({ reportFailure: vi.fn() }))

const frame = { file: '_next/static/chunks/0a~b_c.js', line: 1, column: 20 }
const valid = { type: 'TypeError', route: '/api/*', frames: [frame] }

const post = async (
  body: unknown,
  headers: Record<string, string> = {},
): Promise<number> => {
  const { status } = await receiveBrowserFailure(
    new Request('https://app.example/api/browser-error', {
      method: 'POST',
      headers: {
        origin: 'https://app.example',
        host: 'app.example',
        'x-forwarded-for': 'spoofed, 203.0.113.9',
        ...headers,
      },
      body: JSON.stringify(body),
    }),
  )
  return status
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.mocked(reportFailure).mockReset()
  browserFailureWindows.clear()
})

afterEach(() => {
  vi.useRealTimers()
})

it('passes the reduced error on', async () => {
  expect(await post(valid)).toBe(204)
  expect(reportFailure).toHaveBeenCalledExactlyOnceWith({
    surface: 'browser',
    operation: 'browser-error',
    route: '/api/*',
    error: expect.objectContaining({
      name: 'TypeError',
      message: '',
      stack: 'TypeError\n    at _next/static/chunks/0a~b_c.js:1:20',
    }) as Error,
  })
})

it.each([
  ['a message', { ...valid, message: 'Ana Perez' }],
  ['a type that is not a name', { ...valid, type: 'Ana Perez' }],
  ['a token in the route', { ...valid, route: '/api/Zx81-secretTOKEN_9' }],
  ['a name in the route', { ...valid, route: '/users/ana' }],
  ['a relative route', { ...valid, route: '*' }],
  ['a query', { ...valid, route: '/api?email=ana@example.com' }],
  ['no frames', { ...valid, frames: [] }],
  ['too many frames', { ...valid, frames: Array(21).fill(frame) }],
  [
    'a file of another site',
    { ...valid, frames: [{ ...frame, file: 'https://x.example/a.js' }] },
  ],
  ['a large body', 'x'.repeat(9000)],
])('answers 204 and reports nothing for %s', async (_, body) => {
  expect(await post(body)).toBe(204)
  expect(reportFailure).not.toHaveBeenCalled()
})

it.each(['https://evil.example', 'null', ''])(
  'answers 204 and reports nothing for the origin %j',
  async (origin) => {
    expect(await post(valid, { origin })).toBe(204)
    expect(reportFailure).not.toHaveBeenCalled()
  },
)

it('answers 204 to a request without a body', async () => {
  const { status } = await receiveBrowserFailure(
    new Request('https://app.example/api/browser-error', {
      method: 'POST',
      headers: { origin: 'https://app.example', host: 'app.example' },
    }),
  )
  expect(status).toBe(204)
  expect(reportFailure).not.toHaveBeenCalled()
})

it('takes 10 reports an hour from one address and 30 from everyone', async () => {
  for (let sent = 0; sent < 12; sent += 1)
    await post(valid, { 'x-forwarded-for': `${String(sent)}, 203.0.113.9` })
  expect(reportFailure).toHaveBeenCalledTimes(10)
  for (let sent = 0; sent < 40; sent += 1)
    await post(valid, { 'x-forwarded-for': `198.51.100.${String(sent)}` })
  expect(reportFailure).toHaveBeenCalledTimes(30)
  vi.advanceTimersByTime(3_600_000)
  await post(valid)
  expect(reportFailure).toHaveBeenCalledTimes(31)
})

it('forgets ended windows once there are many', async () => {
  for (let index = 0; index < 10_000; index += 1)
    browserFailureWindows.set(`old${String(index)}`, { count: 1, resetAt: 0 })
  await post(valid)
  expect([...browserFailureWindows.keys()]).toContain('address:203.0.113.9')
  expect(browserFailureWindows.size).toBeLessThan(10)
})

it('counts what is not an address as one sender', async () => {
  for (let sent = 0; sent < 12; sent += 1)
    await post(valid, { 'x-forwarded-for': `made-up-${String(sent)}` })
  expect(reportFailure).toHaveBeenCalledTimes(10)
})

it('takes no new address while the map is full of running windows', async () => {
  for (let index = 0; index < 10_000; index += 1)
    browserFailureWindows.set(`live${String(index)}`, {
      count: 1,
      resetAt: Date.now() + 1000,
    })
  await post(valid)
  expect(reportFailure).not.toHaveBeenCalled()
  expect(browserFailureWindows.size).toBe(10_000)
})
