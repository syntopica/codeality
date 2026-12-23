import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { reportedFailures } from './reportedFailures'
import { reportFailure } from './reportFailure'

const send = vi.fn<typeof fetch>()

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubEnv('SENTRY_DSN', 'https://publickey@ingest.example/42')
  vi.stubEnv('SENTRY_RELEASE', 'abc123')
  vi.stubGlobal('fetch', send.mockResolvedValue(new Response(null)))
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
  reportedFailures.clear()
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  send.mockReset()
})

const sentBody = () => {
  const body = send.mock.calls[0]?.[1]?.body
  return typeof body === 'string' ? body : ''
}
const sentEvent = () =>
  JSON.parse(sentBody().split('\n')[2] ?? '') as Record<string, unknown>

it('sends type, code, stack, operation and release, and nothing personal', async () => {
  const cause = Object.assign(new Error('Duplicate entry ana@example.com'), {
    code: 'ER_DUP_ENTRY',
    sql: "insert into customers values ('B12345678')",
  })
  const error = new TypeError(
    'Failed query for ana@example.com\n    at secret (B12345678:1:2)\nparams: 1,99',
    { cause },
  )
  error.stack = `TypeError: ${error.message}\n    at save (/home/ana/shop/.next/server/chunks/a.js:10:5)\n    at async /home/ana/shop/src/worker.ts:3:1\n    at /home/ana/run.js:1:1`

  await reportFailure({ surface: 'worker', operation: 'orders', error })

  expect(send.mock.calls[0]?.[0]).toBe(
    'https://ingest.example/api/42/envelope/',
  )
  expect(sentBody()).not.toMatch(/ana|B12345678|insert|params|query/i)
  expect(sentEvent()).toMatchObject({
    release: 'abc123',
    platform: 'node',
    transaction: 'orders',
    tags: { surface: 'worker', operation: 'orders', code: 'ER_DUP_ENTRY' },
    exception: {
      values: [
        {
          type: 'TypeError',
          value: 'ER_DUP_ENTRY',
          stacktrace: {
            frames: [
              { filename: 'run.js' },
              { filename: 'src/worker.ts', lineno: 3 },
              {
                function: 'save',
                filename: '.next/server/chunks/a.js',
                lineno: 10,
                colno: 5,
              },
            ],
          },
        },
      ],
    },
  })
})

it('drops a type, a code or a thrown value that is not a plain name', async () => {
  const error = Object.assign(new Error('x'), {
    name: 'Ana Perez',
    code: 'ana@example.com',
  })
  await reportFailure({ surface: 'web', operation: 'odd-error', error })
  await reportFailure({ surface: 'web', operation: 'thrown', error: 'Ana' })
  expect(send).toHaveBeenCalledTimes(2)
  expect(JSON.stringify(send.mock.calls)).not.toMatch(/ana[ @"]/i)
})

it('reports a repeated failure once per interval', async () => {
  const report = {
    surface: 'worker',
    operation: 'tick',
    error: new Error('down'),
  } as const
  await reportFailure(report)
  await reportFailure(report)
  expect(send).toHaveBeenCalledTimes(1)
  vi.advanceTimersByTime(10 * 60 * 1000)
  await reportFailure(report)
  expect(send).toHaveBeenCalledTimes(2)
})

it.each([undefined, '', 'not a url', 'https://ingest.example/42'])(
  'stays silent with the DSN %s',
  async (dsn) => {
    vi.stubEnv('SENTRY_DSN', dsn)
    await reportFailure({ surface: 'web', operation: 'x', error: new Error() })
    expect(send).not.toHaveBeenCalled()
  },
)

it('survives a refused and a failed send', async () => {
  const error = new Error('Ana')
  send.mockResolvedValueOnce(new Response(null, { status: 429 }))
  await reportFailure({ surface: 'web', operation: 'refused', error })
  send.mockRejectedValueOnce(new Error('offline'))
  await reportFailure({ surface: 'web', operation: 'offline', error })
  expect(vi.mocked(console.error).mock.calls).toEqual([
    ['[failure-report] rejected: 429'],
    ['[failure-report] not sent'],
  ])
})
