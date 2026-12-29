import { describe, expect, it } from 'vitest'

import { slowRequest } from '@/rules/slowRequest.js'
import { requestTiming } from '@tests/requestTiming.js'
import { ruleContext } from '@tests/ruleContext.js'
import { snapshotOf } from '@tests/snapshotOf.js'

describe('slowRequest', () => {
  it('reports a data request slower than the threshold, naming the server action', () => {
    const findings = slowRequest(
      snapshotOf([], {
        requests: [
          requestTiming({
            method: 'POST',
            path: '/app?view=reports',
            action: '7f3a9c21b4e8d0aa',
            durationMs: 2480,
          }),
          requestTiming({
            method: 'GET',
            path: '/api/me',
            action: null,
            durationMs: 120,
          }),
        ],
      }),
      ruleContext(),
    )
    expect(findings).toHaveLength(1)
    expect(findings[0]?.subject).toBe(
      'POST /app?view=* (server action 7f3a9c21b4e8)',
    )
    expect(findings[0]?.message).toContain('took 2480ms')
  })
  const find = (path: string) =>
    slowRequest(
      snapshotOf([], { requests: [requestTiming({ path, durationMs: 2000 })] }),
      ruleContext(),
    )[0]
  it.each([
    ['/api/slow?to=1798116959414', '/api/slow?to=1798203359414', true],
    ['/api/slow?to=1', '/api/slow?from=1', false],
    ['/api/slow?to=1', '/api/other?to=1', false],
    ['/ajax?action=list', '/ajax?action=export', false],
    ['/ajax?1798116959414', '/ajax', true],
  ])('compares %s with %s: one finding is %s', (first, second, same) => {
    expect(find(first)?.identity === find(second)?.identity).toBe(same)
  })
  it('keeps the query values in the subject', () => {
    expect(find('/api/slow?to=1798116959414')?.subject).toBe(
      'GET /api/slow?to=1798116959414',
    )
  })
  it('accepts requests within the threshold', () => {
    expect(
      slowRequest(
        snapshotOf([], {
          requests: [
            requestTiming({
              method: 'GET',
              path: '/',
              action: null,
              durationMs: 1000,
            }),
          ],
        }),
        ruleContext(),
      ),
    ).toEqual([])
  })
  it('drops a GET that answered within the threshold when timed again', () => {
    expect(
      slowRequest(
        snapshotOf([], {
          requests: [
            requestTiming({
              method: 'GET',
              path: '/api/fiscal/trays',
              action: null,
              durationMs: 3177,
              retimedMs: 62,
            }),
          ],
        }),
        ruleContext(),
      ),
    ).toEqual([])
  })
  it('reports a GET that is still slow when timed again, with both timings', () => {
    const findings = slowRequest(
      snapshotOf([], {
        requests: [
          requestTiming({
            method: 'GET',
            path: '/api/reports',
            action: null,
            durationMs: 2600,
            retimedMs: 2400,
          }),
        ],
      }),
      ruleContext(),
    )
    expect(findings[0]?.message).toContain('took 2600ms')
    expect(findings[0]?.message).toContain('2400ms again')
  })
  it('prints the query parameter names and none of their values', () => {
    const [finding] = slowRequest(
      snapshotOf([], {
        requests: [
          requestTiming({
            method: 'GET',
            path: '/files?op=list&X-Amz-Signature=abc123&page=2&raw-token&empty=',
            action: null,
            durationMs: 2600,
          }),
        ],
      }),
      ruleContext(),
    )
    expect(finding?.subject).toBe(
      'GET /files?op=list&X-Amz-Signature=*&page=*&*&empty=*',
    )
    expect(finding?.message).not.toContain('abc123')
  })
})
