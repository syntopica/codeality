import type { Page } from 'playwright'
import { describe, expect, it, vi } from 'vitest'

import { retimeSlowRequests } from '@/capture/retimeSlowRequests.js'
import { requestTiming } from '@tests/requestTiming.js'

const pageAnswering = (get: () => Promise<unknown>) => {
  const request = { get: vi.fn(get) }
  return { page: { request } as unknown as Page, request }
}

const answering = (ok: boolean) => async () => Promise.resolve({ ok: () => ok })

describe('retimeSlowRequests', () => {
  it('times a slow GET again at its own address and keeps fast ones untouched', async () => {
    const { page, request } = pageAnswering(answering(true))
    const url = 'https://api.example.com/slow?a=1'
    const timings = await retimeSlowRequests(
      page,
      [
        requestTiming({ url, path: '/slow?a=1', durationMs: 3000 }),
        requestTiming({ path: '/api/fast', durationMs: 40 }),
      ],
      1000,
    )
    expect(request.get).toHaveBeenCalledTimes(1)
    expect(request.get).toHaveBeenCalledWith(url, expect.anything())
    expect(timings[0]?.retimedMs).toBeTypeOf('number')
    expect(timings[1]).not.toHaveProperty('retimedMs')
  })

  it('never repeats a request that could write', async () => {
    const { page, request } = pageAnswering(answering(true))
    const timings = await retimeSlowRequests(
      page,
      [requestTiming({ method: 'POST', path: '/app', durationMs: 3000 })],
      1000,
    )
    expect(request.get).not.toHaveBeenCalled()
    expect(timings[0]).not.toHaveProperty('retimedMs')
  })

  it.each([
    ['fails', async () => Promise.reject(new Error('timeout'))],
    ['is refused', answering(false)],
  ])('keeps the first timing alone when the repeat %s', async (_, get) => {
    const { page } = pageAnswering(get)
    const timings = await retimeSlowRequests(
      page,
      [requestTiming({ path: '/api/slow', durationMs: 3000 })],
      1000,
    )
    expect(timings[0]).not.toHaveProperty('retimedMs')
  })
})
